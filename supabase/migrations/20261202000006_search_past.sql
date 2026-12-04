-- =============================================================================
-- PickleNB — 0006: accent-insensitive search + public past tournaments.
-- =============================================================================

-- Lower-case and strip French accents ("Événement" -> "evenement").
-- translate() keeps it IMMUTABLE and avoids the unaccent extension.
create or replace function public.fold(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select replace(replace(translate(lower(coalesce(t, '')),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ’''',
    'aaaaaaceeeeiiiinooooouuuuyy  '), 'œ', 'oe'), 'æ', 'ae')
$$;

-- search_text = folded title, summary, organizer and venue (whatever the table has).
alter table public.tournaments add column if not exists search_text text not null default '';
alter table public.play_groups add column if not exists search_text text not null default '';
alter table public.clubs       add column if not exists search_text text not null default '';

create or replace function public.listing_search_text() returns trigger
language plpgsql set search_path = '' as $$
declare
  j jsonb := to_jsonb(new);
begin
  new.search_text := public.fold(concat_ws(' ', j ->> 'title', j ->> 'summary',
    j ->> 'organizer_name', j ->> 'venue_name'));
  return new;
end $$;

-- Trigger names sort after "*_guard", so this runs after the guard (BEFORE triggers fire alphabetically).
create trigger tournaments_search before insert or update on public.tournaments
  for each row execute function public.listing_search_text();
create trigger play_groups_search before insert or update on public.play_groups
  for each row execute function public.listing_search_text();
create trigger clubs_search before insert or update on public.clubs
  for each row execute function public.listing_search_text();

-- Past tournaments stay public (archive page, SEO). Only 'published' and
-- 'expired' are visible to everyone; drafts, pending, rejected stay private.
drop policy if exists tournaments_select on public.tournaments;
create policy tournaments_select on public.tournaments for select
  using (status in ('published', 'expired') or owner_id = (select auth.uid()) or (select public.is_admin()));

create index if not exists tournaments_past_idx on public.tournaments (start_date desc)
  where status in ('published', 'expired');

-- Data retention promised in the privacy policy:
--   rate-limit keys (hashed IPs) <= 2 days, admin audit logs <= 2 years.
create or replace function public.purge_old_data() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';
  delete from public.audit_logs where created_at < now() - interval '2 years';
end $$;
revoke execute on function public.purge_old_data() from public, anon, authenticated;

do $$
begin
  perform cron.schedule('picklenb-purge-old-data', '20 5 * * *', 'select public.purge_old_data()');
exception when others then
  raise notice 'pg_cron not available: schedule purge_old_data() another way (%).', sqlerrm;
end $$;
