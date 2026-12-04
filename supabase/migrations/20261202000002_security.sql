-- =============================================================================
-- PickleNB — 0002 security: helper functions, guard triggers, audit, RLS
--
-- Principles
--  * The database is the source of truth for permissions. The UI only mirrors it.
--  * Public (anon) can read published listings only.
--  * Owners can create / edit / cancel / delete their own listings, but can
--    never publish, verify, feature, or touch moderation fields.
--  * Admins = profiles.role = 'admin' AND the JWT is MFA-verified (aal2).
--    Without MFA an admin account has the same rights as a normal user.
--  * Every change made by an admin is written to audit_logs by trigger.
--  * The app never uses the service_role key.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select p.role = 'admin' and not p.is_suspended
       from public.profiles p where p.id = auth.uid()), false)
    and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$$;

-- True for an admin account even without MFA (used by the UI to route admins
-- to the MFA screen; grants nothing by itself).
create or replace function public.is_admin_account() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select p.role = 'admin' and not p.is_suspended
       from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.is_suspended() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_suspended from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.owns_listing(p_type text, p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_type
    when 'tournament' then exists(select 1 from public.tournaments t where t.id = p_id and t.owner_id = auth.uid())
    when 'group'      then exists(select 1 from public.play_groups g where g.id = p_id and g.owner_id = auth.uid())
    when 'club'       then exists(select 1 from public.clubs c where c.id = p_id and c.owner_id = auth.uid())
    else false end
$$;

-- ---------------------------------------------------------------------------
-- Profile creation on sign-up
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  dname text := left(trim(coalesce(meta ->> 'display_name', '')), 60);
  loc text := case when meta ->> 'locale' = 'fr' then 'fr' else 'en' end;
  cid int;
begin
  if char_length(dname) < 2 then
    dname := left(split_part(coalesce(new.email, 'player'), '@', 1), 60);
    if char_length(dname) < 2 then dname := 'Player'; end if;
  end if;
  if (meta ->> 'city_id') ~ '^\d+$' then
    select c.id into cid from public.cities c where c.id = (meta ->> 'city_id')::int;
  end if;
  insert into public.profiles (id, display_name, preferred_locale, city_id, terms_accepted_at)
  values (new.id, dname, loc, cid,
          case when meta ->> 'terms_accepted' = 'true' then now() else null end);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Profile guard: users cannot change their role / suspension.
-- Admins can suspend, but roles change only through the SQL editor.
-- ---------------------------------------------------------------------------
create or replace function public.profile_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if auth.uid() is null then
    return new;  -- SQL editor / service context
  end if;
  new.id := old.id;
  new.created_at := old.created_at;
  new.terms_accepted_at := old.terms_accepted_at;
  new.role := old.role;
  if not public.is_admin() then
    new.is_suspended := old.is_suspended;
  elsif new.id = auth.uid() then
    new.is_suspended := old.is_suspended;  -- an admin cannot suspend themselves
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.profile_guard();

-- ---------------------------------------------------------------------------
-- Listing guard (shared by tournaments, play_groups, clubs)
--  * owners: protected columns are restored, status transitions limited,
--    important edits on a published listing send it back to 'pending'.
--  * admins: free, but rejection needs a reason and official tournaments
--    need a verified sanction to be published.
-- ---------------------------------------------------------------------------
create or replace function public.listing_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  adm boolean := public.is_admin();
  n jsonb := to_jsonb(new);
  o jsonb;
  k text;
  s_old text;
  s_new text;
  changed boolean;
  protected_cols text[] := array['id','owner_id','slug','created_at','verified','verified_at',
    'rejection_reason','featured_until','published_at','submitted_at',
    'sanction_verified','sanction_verified_at'];
  -- fields an owner may change on a published listing without a new review
  minor_cols text[] := array['status','updated_at','submitted_at','registration_status',
    'accepts_new_members','member_count','players_wanted'];
begin
  n := n || jsonb_build_object('updated_at', now());

  if tg_op = 'INSERT' then
    if uid is not null and not adm then
      n := n || jsonb_build_object('owner_id', uid, 'verified', false, 'verified_at', null,
        'rejection_reason', null, 'featured_until', null, 'published_at', null);
      if n ? 'sanction_verified' then
        n := n || jsonb_build_object('sanction_verified', false, 'sanction_verified_at', null);
      end if;
      if n ->> 'status' not in ('draft', 'pending') then
        n := n || jsonb_build_object('status', 'pending');
      end if;
    end if;
    if n ->> 'status' = 'pending' then
      n := n || jsonb_build_object('submitted_at', now());
    elsif n ->> 'status' = 'published' then
      n := n || jsonb_build_object('published_at', now());
    end if;
  else
    o := to_jsonb(old);
    s_old := o ->> 'status';
    s_new := n ->> 'status';

    if uid is not null and not adm then
      foreach k in array protected_cols loop
        if o ? k then
          n := jsonb_set(n, array[k], coalesce(o -> k, 'null'::jsonb));
        end if;
      end loop;

      if s_new is distinct from s_old and s_new not in ('draft', 'pending', 'cancelled') then
        raise exception 'status_not_allowed' using errcode = '42501';
      end if;
      if s_old = 'expired' and s_new is distinct from s_old then
        raise exception 'listing_expired' using errcode = '42501';
      end if;

      changed := (n - minor_cols) is distinct from (o - minor_cols);

      if s_new = 'cancelled' or s_new = 'draft' then
        null;  -- owner may always withdraw or cancel
      elsif s_old = 'published' then
        s_new := case when changed then 'pending' else 'published' end;
      elsif s_old in ('rejected', 'cancelled', 'draft') and s_new = s_old and changed then
        s_new := s_old;  -- editing a draft/rejected listing keeps it there until resubmitted
      end if;
      n := n || jsonb_build_object('status', s_new);

      -- changing anything about the sanction invalidates its verification
      if n ? 'sanction_verified' and (
           (n -> 'kind') is distinct from (o -> 'kind')
        or (n -> 'sanctioning_body') is distinct from (o -> 'sanctioning_body')
        or (n -> 'sanction_proof_url') is distinct from (o -> 'sanction_proof_url')) then
        n := n || jsonb_build_object('sanction_verified', false, 'sanction_verified_at', null);
      end if;

      if s_new = 'pending' and (s_old <> 'pending' or changed) then
        n := n || jsonb_build_object('submitted_at', now(), 'rejection_reason', null);
      end if;
    else
      -- admin or system
      if s_new = 'published' and s_old <> 'published' then
        n := n || jsonb_build_object('published_at', now(), 'rejection_reason', null);
      end if;
      if (n ->> 'verified')::boolean and not (o ->> 'verified')::boolean then
        n := n || jsonb_build_object('verified_at', now());
      elsif not (n ->> 'verified')::boolean then
        n := n || jsonb_build_object('verified_at', null);
      end if;
      if n ? 'sanction_verified' then
        if (n ->> 'sanction_verified')::boolean and not (o ->> 'sanction_verified')::boolean then
          n := n || jsonb_build_object('sanction_verified_at', now());
        elsif not (n ->> 'sanction_verified')::boolean then
          n := n || jsonb_build_object('sanction_verified_at', null);
        end if;
      end if;
    end if;

    if n ->> 'status' = 'rejected' and s_old <> 'rejected'
       and coalesce(trim(n ->> 'rejection_reason'), '') = '' then
      raise exception 'rejection_reason_required' using errcode = '23514';
    end if;
  end if;

  if n ? 'kind' and n ->> 'kind' = 'official' and n ->> 'status' = 'published'
     and not coalesce((n ->> 'sanction_verified')::boolean, false) then
    raise exception 'official_requires_verified_sanction' using errcode = '23514';
  end if;

  new := jsonb_populate_record(new, n);
  return new;
end $$;

create trigger tournaments_guard before insert or update on public.tournaments
  for each row execute function public.listing_guard();
create trigger play_groups_guard before insert or update on public.play_groups
  for each row execute function public.listing_guard();
create trigger clubs_guard before insert or update on public.clubs
  for each row execute function public.listing_guard();

-- ---------------------------------------------------------------------------
-- Audit trail: every write performed by an admin is logged automatically.
-- ---------------------------------------------------------------------------
create or replace function public.audit_admin_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  o jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  act text;
begin
  if not public.is_admin() then
    return null;
  end if;
  if tg_op = 'INSERT' then
    act := 'create';
  elsif tg_op = 'DELETE' then
    act := 'delete';
  elsif (n -> 'status') is distinct from (o -> 'status') then
    act := 'status:' || (n ->> 'status');
  elsif (n -> 'is_suspended') is distinct from (o -> 'is_suspended') then
    act := case when (n ->> 'is_suspended')::boolean then 'suspend' else 'unsuspend' end;
  elsif (n -> 'verified') is distinct from (o -> 'verified') then
    act := case when (n ->> 'verified')::boolean then 'verify' else 'unverify' end;
  elsif (n -> 'sanction_verified') is distinct from (o -> 'sanction_verified') then
    act := case when (n ->> 'sanction_verified')::boolean then 'verify_sanction' else 'unverify_sanction' end;
  else
    act := 'edit';
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), act, tg_table_name,
    ((coalesce(n, o)) ->> 'id')::uuid,
    jsonb_strip_nulls(jsonb_build_object(
      'title', coalesce(n, o) ->> 'title',
      'display_name', coalesce(n, o) ->> 'display_name',
      'from_status', o ->> 'status',
      'to_status', n ->> 'status',
      'reason', n ->> 'rejection_reason')));
  return null;
end $$;

create trigger tournaments_audit after insert or update or delete on public.tournaments
  for each row execute function public.audit_admin_change();
create trigger play_groups_audit after insert or update or delete on public.play_groups
  for each row execute function public.audit_admin_change();
create trigger clubs_audit after insert or update or delete on public.clubs
  for each row execute function public.audit_admin_change();
create trigger profiles_audit after update on public.profiles
  for each row execute function public.audit_admin_change();
create trigger reports_audit after update or delete on public.reports
  for each row execute function public.audit_admin_change();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.cities        enable row level security;
alter table public.profiles      enable row level security;
alter table public.tournaments   enable row level security;
alter table public.play_groups   enable row level security;
alter table public.clubs         enable row level security;
alter table public.reports       enable row level security;
alter table public.listing_views enable row level security;
alter table public.audit_logs    enable row level security;
alter table public.rate_limits   enable row level security;

-- cities: public read, admin write
create policy cities_read on public.cities for select using (true);
create policy cities_admin on public.cities for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- profiles: a user sees / edits only their own; admins see all
create policy profiles_select on public.profiles for select
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update on public.profiles for update
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- listings (same rules for the three tables)
create policy tournaments_select on public.tournaments for select
  using (status = 'published' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy tournaments_insert on public.tournaments for insert to authenticated
  with check ((owner_id = (select auth.uid()) and not (select public.is_suspended()))
              or (select public.is_admin()));
create policy tournaments_update on public.tournaments for update to authenticated
  using ((owner_id = (select auth.uid()) and not (select public.is_suspended())) or (select public.is_admin()))
  with check ((owner_id = (select auth.uid()) and not (select public.is_suspended())) or (select public.is_admin()));
create policy tournaments_delete on public.tournaments for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

create policy play_groups_select on public.play_groups for select
  using (status = 'published' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy play_groups_insert on public.play_groups for insert to authenticated
  with check ((owner_id = (select auth.uid()) and not (select public.is_suspended()))
              or (select public.is_admin()));
create policy play_groups_update on public.play_groups for update to authenticated
  using ((owner_id = (select auth.uid()) and not (select public.is_suspended())) or (select public.is_admin()))
  with check ((owner_id = (select auth.uid()) and not (select public.is_suspended())) or (select public.is_admin()));
create policy play_groups_delete on public.play_groups for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

create policy clubs_select on public.clubs for select
  using (status = 'published' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy clubs_insert on public.clubs for insert to authenticated
  with check ((owner_id = (select auth.uid()) and not (select public.is_suspended()))
              or (select public.is_admin()));
create policy clubs_update on public.clubs for update to authenticated
  using ((owner_id = (select auth.uid()) and not (select public.is_suspended())) or (select public.is_admin()))
  with check ((owner_id = (select auth.uid()) and not (select public.is_suspended())) or (select public.is_admin()));
create policy clubs_delete on public.clubs for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- reports: anyone may file one; only admins read / handle them
create policy reports_insert on public.reports for insert to anon, authenticated
  with check (status = 'open' and resolved_by is null and resolved_at is null
              and (reporter_id is null or reporter_id = (select auth.uid())));
create policy reports_admin_select on public.reports for select using ((select public.is_admin()));
create policy reports_admin_update on public.reports for update
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy reports_admin_delete on public.reports for delete using ((select public.is_admin()));

-- listing views: owners see stats of their listings, admins see all.
-- Writes happen only through track_listing_event() (security definer).
create policy listing_views_select on public.listing_views for select
  using ((select public.is_admin()) or public.owns_listing(listing_type, listing_id));

-- audit logs: admins read; nobody updates or deletes through the API
create policy audit_logs_select on public.audit_logs for select using ((select public.is_admin()));

-- rate_limits: no policy at all → only security-definer functions touch it.

-- Defence in depth on table privileges
revoke all on public.rate_limits from anon, authenticated;
revoke insert, update, delete on public.audit_logs from anon, authenticated;
revoke insert, update, delete on public.listing_views from anon, authenticated;
revoke insert, delete on public.profiles from anon, authenticated;
revoke all on public.tournaments, public.play_groups, public.clubs from anon;
grant select on public.tournaments, public.play_groups, public.clubs to anon;
revoke update, delete on public.reports from anon;
