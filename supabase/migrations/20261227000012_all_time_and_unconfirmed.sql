-- =============================================================================
-- PickleNB — 0012: figures since the site opened, and accounts that never
-- confirmed their email (to send them the link again). Admin only (role + MFA).
-- =============================================================================
create or replace function public.admin_all_time_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Moncton')::date;
  first_day date;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select min(day) into first_day from public.site_visits;
  return jsonb_build_object(
    'since',          first_day,
    -- one visit = one browser on one day
    'visits',         (select coalesce(sum(visitors), 0) from public.site_visits),
    'visitors',       (select coalesce(sum(visitors), 0) from public.site_visits where gap = 32767),
    'listing_views',  (select coalesce(sum(views), 0) from public.listing_views),
    'listing_clicks', (select coalesce(sum(outbound_clicks), 0) from public.listing_views),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', x.day, 'visitors', x.visitors) order by x.day)
        from (select d::date as day, coalesce(sum(v.visitors), 0)::int as visitors
                from generate_series(first_day::timestamp, today::timestamp, interval '1 day') d
                left join public.site_visits v on v.day = d::date
               group by d) x), '[]'::jsonb)
  );
end $$;

revoke execute on function public.admin_all_time_stats() from public, anon;
grant execute on function public.admin_all_time_stats() to authenticated;

create or replace function public.admin_unconfirmed_users()
returns table (id uuid, email text, display_name text, created_at timestamptz, last_sent_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.display_name, p.created_at, u.confirmation_sent_at
      from auth.users u join public.profiles p on p.id = u.id
     where u.email_confirmed_at is null and u.email is not null and not p.is_suspended
     order by p.created_at desc
     limit 500;
end $$;

revoke execute on function public.admin_unconfirmed_users() from public, anon;
grant execute on function public.admin_unconfirmed_users() to authenticated;
