-- =============================================================================
-- PickleNB — 0011: visitors per day (last 30 days) for the admin chart.
-- =============================================================================
create or replace function public.admin_visit_daily() returns table (day date, visitors bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Moncton')::date;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select d::date, coalesce(sum(v.visitors), 0)::bigint
      from generate_series((today - 29)::timestamp, today::timestamp, interval '1 day') d
      left join public.site_visits v on v.day = d::date
     group by d order by d;
end $$;

revoke execute on function public.admin_visit_daily() from public, anon;
grant execute on function public.admin_visit_daily() to authenticated;
