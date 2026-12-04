-- =============================================================================
-- PickleNB — 0001 core schema
-- Tables: cities, profiles, tournaments, groups, clubs, reports,
--         listing_views, audit_logs, rate_limits
-- All listing tables share the same "envelope" columns (id, owner_id, slug,
-- status, content_lang, timestamps, verification, monetization hooks).
-- =============================================================================

-- gen_random_uuid() is built into PostgreSQL 13+, no extension needed.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.listing_status as enum
  ('draft', 'pending', 'published', 'rejected', 'cancelled', 'expired');
create type public.court_type as enum ('indoor', 'outdoor', 'both');
create type public.tournament_kind as enum ('official', 'community');
create type public.registration_status as enum ('open', 'full', 'closed', 'upcoming');
create type public.user_role as enum ('user', 'admin');
create type public.report_status as enum ('open', 'resolved', 'dismissed');

-- ---------------------------------------------------------------------------
-- Cities (normalized list of New Brunswick municipalities and communities)
-- ---------------------------------------------------------------------------
create table public.cities (
  id         serial primary key,
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_en    text not null,
  name_fr    text not null,
  region     text,            -- county / region, informational
  is_active  boolean not null default true
);

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users, created by trigger on sign-up)
-- No personal data beyond what the sign-up form collects.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  display_name      text not null check (char_length(display_name) between 2 and 60),
  city_id           int references public.cities (id) on delete set null,
  preferred_locale  text not null default 'en' check (preferred_locale in ('en', 'fr')),
  role              public.user_role not null default 'user',
  is_suspended      boolean not null default false,
  terms_accepted_at timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Shared constraints helpers
-- ---------------------------------------------------------------------------
-- Allowed level values (multi-select)
create or replace function public.valid_levels(arr text[]) returns boolean
language sql immutable as $$
  select arr is not null and cardinality(arr) > 0
     and arr <@ array['all','beginner','2.0-2.5','3.0','3.5','4.0','4.5','5.0+']::text[]
$$;

create or replace function public.valid_url(u text) returns boolean
language sql immutable as $$
  select u is null or (u ~* '^https?://[^\s<>"]+$' and char_length(u) <= 500)
$$;

-- ---------------------------------------------------------------------------
-- Tournaments (official + community share one table, distinguished by kind)
-- ---------------------------------------------------------------------------
create table public.tournaments (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references public.profiles (id) on delete cascade,
  slug                text not null unique check (slug ~ '^[a-z0-9-]+$'),
  status              public.listing_status not null default 'pending',
  content_lang        text not null default 'en' check (content_lang in ('en', 'fr')),
  kind                public.tournament_kind not null default 'community',

  -- required
  title               text not null check (char_length(title) between 3 and 120),
  summary             text not null check (char_length(summary) between 10 and 400),
  organizer_name      text not null check (char_length(organizer_name) between 2 and 120),
  city_id             int not null references public.cities (id),
  venue_name          text not null check (char_length(venue_name) between 2 and 150),
  venue_address       text not null check (char_length(venue_address) between 5 and 200),
  start_date          date not null,
  start_time          time not null,
  court_type          public.court_type not null,
  levels              text[] not null check (public.valid_levels(levels)),
  categories          text[] not null check (
                        cardinality(categories) > 0 and categories <@ array[
                          'mens_singles','womens_singles','mens_doubles','womens_doubles',
                          'mixed_doubles','open_doubles','other']::text[]),
  is_free             boolean not null default false,
  entry_fee           numeric(8,2) check (entry_fee is null or entry_fee >= 0),
  registration_status public.registration_status not null default 'open',

  -- contact (organizer chooses what is public)
  registration_url    text check (public.valid_url(registration_url)),
  contact_email       text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone       text check (contact_phone is null or char_length(contact_phone) <= 30),

  -- optional
  details             text check (details is null or char_length(details) <= 4000),
  image_path          text,
  end_date            date,
  end_time            time,
  registration_deadline date,
  max_participants    int check (max_participants is null or max_participants between 2 and 5000),
  format              text check (format is null or format in
                        ('round_robin','single_elimination','double_elimination','round_robin_playoffs','other')),
  website_url         text check (public.valid_url(website_url)),
  facebook_url        text check (public.valid_url(facebook_url)),
  prizes              text check (prizes is null or char_length(prizes) <= 500),
  age_categories      text check (age_categories is null or char_length(age_categories) <= 200),
  dupr_url            text check (public.valid_url(dupr_url)),

  -- official only
  sanctioning_body    text check (sanctioning_body is null or char_length(sanctioning_body) <= 150),
  sanction_proof_url  text check (public.valid_url(sanction_proof_url)),
  sanction_verified   boolean not null default false,  -- admin-only
  sanction_verified_at timestamptz,                    -- admin-only

  -- envelope (admin-only fields are protected by trigger)
  verified            boolean not null default false,  -- "verified by PickleNB" (admin-only)
  verified_at         timestamptz,
  rejection_reason    text check (rejection_reason is null or char_length(rejection_reason) <= 1000),
  featured_until      timestamptz,                     -- future monetization hook (admin-only)
  submitted_at        timestamptz,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint tournaments_fee check (is_free or entry_fee is not null),
  constraint tournaments_contact check (
    registration_url is not null or contact_email is not null or contact_phone is not null),
  constraint tournaments_dates check (end_date is null or end_date >= start_date),
  constraint tournaments_official check (
    kind = 'community' or (sanctioning_body is not null and sanction_proof_url is not null))
);

create index tournaments_public_idx on public.tournaments (status, start_date);
create index tournaments_city_idx on public.tournaments (city_id);
create index tournaments_owner_idx on public.tournaments (owner_id);

-- ---------------------------------------------------------------------------
-- Groups ("Find a Group")
-- Table is named play_groups because "groups" is awkward in SQL (GROUP BY).
-- ---------------------------------------------------------------------------
create table public.play_groups (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references public.profiles (id) on delete cascade,
  slug                text not null unique check (slug ~ '^[a-z0-9-]+$'),
  status              public.listing_status not null default 'pending',
  content_lang        text not null default 'en' check (content_lang in ('en', 'fr')),

  -- required
  title               text not null check (char_length(title) between 3 and 120),
  summary             text not null check (char_length(summary) between 10 and 400),
  city_id             int not null references public.cities (id),
  levels              text[] not null check (public.valid_levels(levels)),
  group_type          text not null check (group_type in
                        ('recreational','competitive','beginners','seniors','youth','open')),
  frequency           text not null check (frequency in
                        ('daily','weekly','monthly','occasional','flexible')),
  group_lang          text not null check (group_lang in ('en','fr','bilingual')),
  is_free             boolean not null default true,
  fee                 numeric(8,2) check (fee is null or fee >= 0),
  accepts_new_members boolean not null default true,

  -- contact
  join_url            text check (public.valid_url(join_url)),
  contact_email       text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone       text check (contact_phone is null or char_length(contact_phone) <= 30),

  -- optional
  details             text check (details is null or char_length(details) <= 4000),
  image_path          text,
  venue_name          text check (venue_name is null or char_length(venue_name) <= 150),
  venue_address       text check (venue_address is null or char_length(venue_address) <= 200),
  member_count        int check (member_count is null or member_count between 0 and 10000),
  players_wanted      int check (players_wanted is null or players_wanted between 0 and 1000),
  usual_days          text[] check (usual_days is null or usual_days <@ array['mon','tue','wed','thu','fri','sat','sun']::text[]),
  usual_times         text check (usual_times is null or char_length(usual_times) <= 120),
  court_type          public.court_type,
  age_range           text check (age_range is null or char_length(age_range) <= 60),
  facebook_url        text check (public.valid_url(facebook_url)),
  messenger_url       text check (public.valid_url(messenger_url)),
  whatsapp_url        text check (public.valid_url(whatsapp_url)),
  other_url           text check (public.valid_url(other_url)),

  -- envelope
  verified            boolean not null default false,
  verified_at         timestamptz,
  rejection_reason    text check (rejection_reason is null or char_length(rejection_reason) <= 1000),
  featured_until      timestamptz,
  submitted_at        timestamptz,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint groups_fee check (is_free or fee is not null),
  constraint groups_contact check (
    join_url is not null or contact_email is not null or contact_phone is not null
    or facebook_url is not null or messenger_url is not null or whatsapp_url is not null)
);

create index play_groups_public_idx on public.play_groups (status, published_at desc);
create index play_groups_city_idx on public.play_groups (city_id);
create index play_groups_owner_idx on public.play_groups (owner_id);

-- ---------------------------------------------------------------------------
-- Clubs
-- ---------------------------------------------------------------------------
create table public.clubs (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references public.profiles (id) on delete cascade,
  slug                text not null unique check (slug ~ '^[a-z0-9-]+$'),
  status              public.listing_status not null default 'pending',
  content_lang        text not null default 'en' check (content_lang in ('en', 'fr')),

  -- required
  title               text not null check (char_length(title) between 3 and 120),
  summary             text not null check (char_length(summary) between 10 and 400),
  city_id             int not null references public.cities (id),
  address             text not null check (char_length(address) between 5 and 200),
  court_type          public.court_type not null,
  languages           text[] not null check (cardinality(languages) > 0 and languages <@ array['en','fr']::text[]),
  levels              text[] not null check (public.valid_levels(levels)),
  accepts_new_members boolean not null default true,

  -- contact
  join_url            text check (public.valid_url(join_url)),
  contact_email       text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone       text check (contact_phone is null or char_length(contact_phone) <= 30),

  -- optional
  details             text check (details is null or char_length(details) <= 4000),
  logo_path           text,
  image_path          text,
  website_url         text check (public.valid_url(website_url)),
  facebook_url        text check (public.valid_url(facebook_url)),
  instagram_url       text check (public.valid_url(instagram_url)),
  court_count         int check (court_count is null or court_count between 1 and 200),
  schedule            text check (schedule is null or char_length(schedule) <= 500),
  annual_fee          numeric(8,2) check (annual_fee is null or annual_fee >= 0),
  drop_in_fee         numeric(8,2) check (drop_in_fee is null or drop_in_fee >= 0),
  affiliation         text check (affiliation is null or char_length(affiliation) <= 150),
  services            text[] check (services is null or services <@ array[
                        'open_play','private_lessons','group_lessons','leagues','tournaments',
                        'equipment_rental','court_rental','youth_programs','beginner_programs']::text[]),

  -- envelope
  verified            boolean not null default false,
  verified_at         timestamptz,
  rejection_reason    text check (rejection_reason is null or char_length(rejection_reason) <= 1000),
  featured_until      timestamptz,
  submitted_at        timestamptz,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint clubs_contact check (
    join_url is not null or contact_email is not null or contact_phone is not null or website_url is not null)
);

create index clubs_public_idx on public.clubs (status, title);
create index clubs_city_idx on public.clubs (city_id);
create index clubs_owner_idx on public.clubs (owner_id);

-- ---------------------------------------------------------------------------
-- Reports (anyone can flag a listing)
-- ---------------------------------------------------------------------------
create table public.reports (
  id            uuid primary key default gen_random_uuid(),
  listing_type  text not null check (listing_type in ('tournament','group','club')),
  listing_id    uuid not null,
  reason        text not null check (reason in ('abusive','fraudulent','incorrect','other')),
  details       text check (details is null or char_length(details) <= 1000),
  reporter_id   uuid references public.profiles (id) on delete set null,
  status        public.report_status not null default 'open',
  resolved_by   uuid,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index reports_status_idx on public.reports (status, created_at desc);

-- ---------------------------------------------------------------------------
-- Listing views & outbound clicks — aggregated per day, no IP / no cookie.
-- ---------------------------------------------------------------------------
create table public.listing_views (
  listing_type    text not null check (listing_type in ('tournament','group','club')),
  listing_id      uuid not null,
  day             date not null,
  views           int not null default 0,
  outbound_clicks int not null default 0,
  primary key (listing_type, listing_id, day)
);

-- ---------------------------------------------------------------------------
-- Audit log of administrative actions (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id           bigserial primary key,
  actor_id     uuid,
  action       text not null,
  target_type  text not null,
  target_id    uuid,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- Rate limiting buckets (fixed window, keys are hashed)
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  key           text primary key,
  window_start  timestamptz not null,
  hits          int not null
);
