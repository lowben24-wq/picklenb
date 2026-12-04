-- =============================================================================
-- PickleNB — 0008: listings can be written in French AND English.
-- content_lang: 'en' | 'fr' | 'bilingual'
-- =============================================================================

alter table public.tournaments drop constraint if exists tournaments_content_lang_check;
alter table public.tournaments add constraint tournaments_content_lang_check
  check (content_lang in ('en', 'fr', 'bilingual'));

alter table public.play_groups drop constraint if exists play_groups_content_lang_check;
alter table public.play_groups add constraint play_groups_content_lang_check
  check (content_lang in ('en', 'fr', 'bilingual'));

alter table public.clubs drop constraint if exists clubs_content_lang_check;
alter table public.clubs add constraint clubs_content_lang_check
  check (content_lang in ('en', 'fr', 'bilingual'));
