-- =============================================================================
-- PickleNB — 0009: more edits allowed on a published listing without review.
--
-- Before: any change except registration status / member counts sent a
-- published listing back to 'pending' (hidden until re-approved).
-- Now also free of review: times, end date, fees, registration deadline,
-- max participants, group days/times. Title, description, dates, venue,
-- links and contacts still require a new review.
-- Same function as 0002 with a longer minor_cols list.
-- =============================================================================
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
    'accepts_new_members','member_count','players_wanted',
    -- 0009: practical details that change often and carry no links
    'start_time','end_date','end_time','is_free','entry_fee','fee',
    'registration_deadline','max_participants','usual_days','usual_times'];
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
