-- =============================================================================
-- PickleNB — 0007: anonymous unique-visitor counts for the admin dashboard.
--
-- No cookie, no IP, no identifier. The browser only remembers the date of its
-- last visit (localStorage) and, at most once a day, sends how many days have
-- passed since then. We keep one counter per (day, gap):
--   * visitors on day D          = sum(visitors) where day = D
--   * unique visitors over N days = visits in the window whose previous visit
--     was before the window (gap > day - window_start)
--   * unique visitors ever        = first visits (gap = 32767)
-- =============================================================================

create table if not exists public.site_visits (
  day      date     not null,
  gap      smallint not null check (gap between 1 and 31 or gap = 32767),
  visitors int      not null default 0,
  primary key (day, gap)
);

alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;
-- No policies: only the security-definer functions below touch this table.

-- p_gap: days since this browser's previous visit; null = first visit ever.
create or replace function public.track_visit(p_gap int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Moncton')::date;
  g smallint;
begin
  if p_gap is null then g := 32767;
  elsif p_gap < 1 then return;          -- same day: already counted
  else g := least(p_gap, 31);           -- windows are at most 30 days
  end if;
  insert into public.site_visits as s (day, gap, visitors) values (today, g, 1)
  on conflict (day, gap) do update set visitors = s.visitors + 1;
end $$;

revoke execute on function public.track_visit(int) from public;
grant execute on function public.track_visit(int) to anon, authenticated;

create or replace function public.admin_visit_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Moncton')::date;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'visitors_today', (select coalesce(sum(visitors), 0) from public.site_visits where day = today),
    'visitors_7d',    (select coalesce(sum(visitors), 0) from public.site_visits
                        where day > today - 7 and gap > day - (today - 6)),
    'visitors_30d',   (select coalesce(sum(visitors), 0) from public.site_visits
                        where day > today - 30 and gap > day - (today - 29)),
    'visitors_total', (select coalesce(sum(visitors), 0) from public.site_visits where gap = 32767),
    'since',          (select min(day) from public.site_visits)
  );
end $$;

revoke execute on function public.admin_visit_stats() from public, anon;
grant execute on function public.admin_visit_stats() to authenticated;
