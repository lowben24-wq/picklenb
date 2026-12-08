-- =============================================================================
-- PickleNB — 0010: a tournament announced early may not have a start time or
-- an entry fee yet (shown as "to be confirmed"). The public form still
-- requires both; only listings added by an admin in SQL use this.
-- =============================================================================
alter table public.tournaments alter column start_time drop not null;
alter table public.tournaments drop constraint if exists tournaments_fee;
