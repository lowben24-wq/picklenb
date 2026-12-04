-- =============================================================================
-- PickleNB — 0003 RPC functions: rate limiting, tracking, expiry, admin tools,
-- account deletion. All are SECURITY DEFINER with an empty search_path and
-- check permissions themselves.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Rate limiting (fixed window). Returns true when the call is allowed.
-- Keys are built server-side (action + hashed IP or user id).
-- ---------------------------------------------------------------------------
create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  cur public.rate_limits;
begin
  if p_key is null or char_length(p_key) > 200 or p_max < 1 or p_window_seconds < 1 then
    return false;
  end if;

  -- opportunistic cleanup (~2% of calls)
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;

  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                    then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                    then now() else r.window_start end
  returning * into cur;

  return cur.hits <= p_max;
end $$;

-- ---------------------------------------------------------------------------
-- Anonymous, aggregated view / outbound-click counter.
-- Only counts published listings. No IP, no cookie, no user id stored.
-- ---------------------------------------------------------------------------
create or replace function public.track_listing_event(p_type text, p_id uuid, p_event text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  ok boolean;
  today date := (now() at time zone 'America/Moncton')::date;
begin
  if p_event not in ('view', 'click') then return; end if;
  ok := case p_type
    when 'tournament' then exists(select 1 from public.tournaments where id = p_id and status = 'published')
    when 'group'      then exists(select 1 from public.play_groups where id = p_id and status = 'published')
    when 'club'       then exists(select 1 from public.clubs where id = p_id and status = 'published')
    else false end;
  if not ok then return; end if;

  insert into public.listing_views as v (listing_type, listing_id, day, views, outbound_clicks)
  values (p_type, p_id, today,
          case when p_event = 'view' then 1 else 0 end,
          case when p_event = 'click' then 1 else 0 end)
  on conflict (listing_type, listing_id, day) do update
    set views = v.views + excluded.views,
        outbound_clicks = v.outbound_clicks + excluded.outbound_clicks;
end $$;

-- ---------------------------------------------------------------------------
-- Tournament expiry: published tournaments whose last day is over.
-- Public queries also filter on dates, so the site stays correct even if the
-- scheduled job is late.
-- ---------------------------------------------------------------------------
create or replace function public.expire_past_tournaments() returns int
language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  update public.tournaments
     set status = 'expired'
   where status = 'published'
     and coalesce(end_date, start_date) < (now() at time zone 'America/Moncton')::date;
  get diagnostics n = row_count;
  return n;
end $$;

-- Only the scheduler / SQL editor may run it.
revoke execute on function public.expire_past_tournaments() from public, anon, authenticated;

-- Schedule daily at 05:10 UTC (≈ 1–2 a.m. in Moncton) when pg_cron exists.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('picklenb-expire-tournaments', '10 5 * * *',
                        'select public.expire_past_tournaments()');
exception when others then
  raise notice 'pg_cron not available: schedule expire_past_tournaments() another way (%).', sqlerrm;
end $$;

-- ---------------------------------------------------------------------------
-- Account self-deletion. Cascades to profile and listings.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin tools (require role = admin + MFA)
-- ---------------------------------------------------------------------------
create or replace function public.admin_user_contact(p_user uuid)
returns table (email text, display_name text, preferred_locale text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select u.email::text, p.display_name, p.preferred_locale
      from auth.users u join public.profiles p on p.id = u.id
     where u.id = p_user;
end $$;

create or replace function public.admin_list_users(p_search text default null, p_limit int default 100)
returns table (
  id uuid, email text, display_name text, role public.user_role, is_suspended boolean,
  created_at timestamptz, email_confirmed boolean, listing_count bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.display_name, p.role, p.is_suspended, p.created_at,
           u.email_confirmed_at is not null,
           (select count(*) from public.tournaments t where t.owner_id = p.id)
         + (select count(*) from public.play_groups g where g.owner_id = p.id)
         + (select count(*) from public.clubs c where c.owner_id = p.id)
      from public.profiles p join auth.users u on u.id = p.id
     where p_search is null or p_search = ''
        or u.email ilike '%' || p_search || '%'
        or p.display_name ilike '%' || p_search || '%'
     order by p.created_at desc
     limit least(greatest(p_limit, 1), 500);
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Moncton')::date;
  res jsonb;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'users_total',        (select count(*) from public.profiles),
    'users_new_7d',       (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'users_new_30d',      (select count(*) from public.profiles where created_at >= now() - interval '30 days'),
    'official_published', (select count(*) from public.tournaments where kind = 'official' and status = 'published'),
    'community_published',(select count(*) from public.tournaments where kind = 'community' and status = 'published'),
    'groups_published',   (select count(*) from public.play_groups where status = 'published'),
    'clubs_published',    (select count(*) from public.clubs where status = 'published'),
    'pending_total',      (select count(*) from public.tournaments where status = 'pending')
                        + (select count(*) from public.play_groups where status = 'pending')
                        + (select count(*) from public.clubs where status = 'pending'),
    'reports_open',       (select count(*) from public.reports where status = 'open'),
    'listings_created_30d',
                          (select count(*) from public.tournaments where created_at >= now() - interval '30 days')
                        + (select count(*) from public.play_groups where created_at >= now() - interval '30 days')
                        + (select count(*) from public.clubs where created_at >= now() - interval '30 days'),
    'views_today',        (select coalesce(sum(views), 0) from public.listing_views where day = today),
    'views_7d',           (select coalesce(sum(views), 0) from public.listing_views where day > today - 7),
    'views_30d',          (select coalesce(sum(views), 0) from public.listing_views where day > today - 30),
    'clicks_7d',          (select coalesce(sum(outbound_clicks), 0) from public.listing_views where day > today - 7),
    'clicks_30d',         (select coalesce(sum(outbound_clicks), 0) from public.listing_views where day > today - 30),
    'top_listings', coalesce((
      select jsonb_agg(x order by x.views desc)
        from (
          select v.listing_type as type, v.listing_id as id,
                 sum(v.views)::int as views, sum(v.outbound_clicks)::int as clicks,
                 coalesce(t.title, g.title, c.title) as title,
                 coalesce(t.slug, g.slug, c.slug) as slug
            from public.listing_views v
            left join public.tournaments t on v.listing_type = 'tournament' and t.id = v.listing_id
            left join public.play_groups g on v.listing_type = 'group' and g.id = v.listing_id
            left join public.clubs c on v.listing_type = 'club' and c.id = v.listing_id
           where v.day > today - 30
           group by v.listing_type, v.listing_id, t.title, g.title, c.title, t.slug, g.slug, c.slug
           order by sum(v.views) desc
           limit 10) x), '[]'::jsonb)
  ) into res;
  return res;
end $$;

revoke execute on function public.admin_user_contact(uuid) from public, anon;
revoke execute on function public.admin_list_users(text, int) from public, anon;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_user_contact(uuid) to authenticated;
grant execute on function public.admin_list_users(text, int) to authenticated;
grant execute on function public.admin_stats() to authenticated;
