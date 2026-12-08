-- PickleNB : import de 10 tournois 2027, EN ATTENTE (rien n'est public avant approbation dans l'admin).
-- Relançable sans doublon (slug unique). Exige la migration 0010.

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'new-years-bash-fredericton-2027',
  '4th Annual New Year''s Bash / 4e fête du Nouvel An',
  'Tournoi DUPR en double. 4 matchs garantis. / DUPR doubles tournament. 4 games guaranteed.',
  'Oromocto & Area Pickleball Club',
  'BackSpin Fredericton',
  'Doak Road',
  '2027-01-02',
  '2027-01-03',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  45,
  'open',
  'https://pickleballtournaments.com/tournaments/4th-annual-new-years-bash-4e-edition-de-la-fete-du-nouvel-an',
  null,
  '2026-12-08',
  'round_robin',
  'Samedi : doubles féminin et masculin. Dimanche : double mixte et jeunesse. Adhésion à Pickleball Canada obligatoire.
Saturday: women''s and men''s doubles. Sunday: mixed and youth doubles. Pickleball Canada membership required.
Heures de début à confirmer. / Start times to be confirmed.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'icebreaker-open-miramichi-2027',
  'IceBreaker Open',
  'Tournoi DUPR en double à Miramichi. 4 matchs garantis. / DUPR doubles tournament in Miramichi. 4 games guaranteed.',
  'IceBreaker Open',
  'Miramichi Valley High School',
  '345 McKenna St',
  '2027-01-16',
  '2027-01-17',
  null,
  array['3.0','3.5','4.0','4.5','5.0+'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  40,
  'open',
  'https://pickleballtournaments.com/tournaments/icebreaker-open',
  null,
  '2027-01-05',
  'round_robin_playoffs',
  'Samedi : doubles masculin et féminin. Dimanche : double mixte. Catégorie Open : cote de 4.0 et plus.
Saturday: men''s and women''s doubles. Sunday: mixed doubles. Open division: rating of 4.0 and up.
Heures de début à confirmer. / Start times to be confirmed.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'miramichi'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'rendez-vous-v-dieppe-2027',
  'Rendez-Vous V Dieppe 2027',
  'Tournoi DUPR en double au profit des Jeux de l''Acadie (Sud-Est). 4 matchs minimum. / DUPR doubles tournament supporting the Jeux de l''Acadie (Sud-Est). 4 games minimum.',
  'Rendez-Vous Dieppe',
  'École Antonine-Maillet',
  '1630, boul. Dieppe',
  '2027-02-05',
  '2027-02-06',
  '18:00',
  array['3.0','3.5','4.0','4.5','5.0+'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  40,
  'upcoming',
  'https://pickleballtournaments.com/tournaments/rendez-vous-v-dieppe-2027',
  null,
  '2027-01-17',
  'round_robin',
  'Inscriptions dès le 12 décembre 2026, 8 h. 40 $ pour une catégorie, 20 $ pour une catégorie additionnelle. 16 ans et plus. Protection des yeux obligatoire.
Vendredi 18 h : mixte. Samedi 9 h : hommes. Samedi vers 13 h 30 : femmes.

Registration opens December 12, 2026 at 8 a.m. $40 for one category, $20 for an additional one. Ages 16 and up. Eye protection is mandatory.
Friday 6 p.m.: mixed. Saturday 9 a.m.: men. Saturday around 1:30 p.m.: women.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'dieppe'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'backspin-showdown-1-2027',
  '2027 BackSpin Showdown Series 1',
  'Premier tournoi de la série BackSpin Showdown 2027. Tournoi DUPR en double. / First tournament of the 2027 BackSpin Showdown Series. DUPR doubles tournament.',
  'BackSpin Fredericton',
  'BackSpin Fredericton',
  'Doak Road',
  '2027-02-05',
  '2027-02-07',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  null,
  'upcoming',
  'https://pickleballtournaments.com/tournaments/the-2027-backspin-showdown-1',
  null,
  '2027-01-30',
  'round_robin_playoffs',
  'Inscriptions dès le 4 janvier 2027, 19 h. Collations sur place.
Registration opens January 4, 2027 at 7 p.m. Snacks on site.
Prix et heures à confirmer. / Price and times to be confirmed.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'backspin-showdown-2-2027',
  '2027 BackSpin Showdown Series 2',
  'Deuxième tournoi de la série BackSpin Showdown 2027. Tournoi DUPR. / Second tournament of the 2027 BackSpin Showdown Series. DUPR tournament.',
  'BackSpin Fredericton',
  'BackSpin Fredericton',
  'Doak Road',
  '2027-04-02',
  '2027-04-04',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  null,
  'upcoming',
  null,
  'support@picklenb.ca',
  null,
  null,
  'Niveaux, catégories, heures et prix à confirmer par l''organisation.
Levels, categories, times and price to be confirmed by the organizers.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'ms-nb-north-america-challenge-2027',
  'Ms. NB North America 2027 Challenge',
  'Tournoi-bénéfice DUPR à Shippagan. Une partie des profits ira à l''Accueil Ste-Famille de Tracadie. / DUPR fundraiser in Shippagan. Part of the proceeds goes to Accueil Ste-Famille in Tracadie.',
  'Ms. NB North America Challenge',
  'Centre Rhéal-Cormier',
  '155, rue Degrâce',
  '2027-04-23',
  '2027-04-25',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  45,
  'upcoming',
  'https://pickleballtournaments.com/tournaments/ms-nb-north-america-2027-challenge',
  null,
  '2027-04-15',
  'round_robin',
  'Inscriptions dès le 5 janvier 2027, 8 h. 19 ans et plus. 4 matchs garantis. Ouvert aux joueurs de partout.
Registration opens January 5, 2027 at 8 a.m. Ages 19 and up. 4 games guaranteed. Open to players from everywhere.
Heures de début à confirmer. / Start times to be confirmed.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'shippagan'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'backspin-showdown-3-2027',
  '2027 BackSpin Showdown Series 3',
  'Troisième tournoi de la série BackSpin Showdown 2027. Tournoi DUPR. / Third tournament of the 2027 BackSpin Showdown Series. DUPR tournament.',
  'BackSpin Fredericton',
  'BackSpin Fredericton',
  'Doak Road',
  '2027-06-18',
  '2027-06-20',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  null,
  'upcoming',
  null,
  'support@picklenb.ca',
  null,
  null,
  'Niveaux, catégories, heures et prix à confirmer par l''organisation.
Levels, categories, times and price to be confirmed by the organizers.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'freddy-beach-open-2027',
  'Freddy Beach Open 2027',
  'Tournoi DUPR de trois jours à Fredericton, avec arbitres. / Three-day DUPR tournament in Fredericton, with referees.',
  'Freddy Beach Open',
  'Volvo Cars New Brunswick Tennis Centre',
  'Fredericton, NB',
  '2027-09-03',
  '2027-09-05',
  null,
  array['all'],
  array['mens_singles','womens_singles','mens_doubles','womens_doubles','mixed_doubles'],
  null,
  'upcoming',
  null,
  'support@picklenb.ca',
  null,
  null,
  'Annoncé par l''organisation comme homologué par Pickleball Canada (non vérifié par PickleNB).
Announced by the organizers as Pickleball Canada sanctioned (not verified by PickleNB).
Niveaux, catégories, heures et prix à confirmer par l''organisation.
Levels, categories, times and price to be confirmed by the organizers.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'backspin-showdown-4-2027',
  '2027 BackSpin Showdown Series 4',
  'Quatrième tournoi de la série BackSpin Showdown 2027. Tournoi DUPR. / Fourth tournament of the 2027 BackSpin Showdown Series. DUPR tournament.',
  'BackSpin Fredericton',
  'BackSpin Fredericton',
  'Doak Road',
  '2027-10-01',
  '2027-10-03',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  null,
  'upcoming',
  null,
  'support@picklenb.ca',
  null,
  null,
  'Niveaux, catégories, heures et prix à confirmer par l''organisation.
Levels, categories, times and price to be confirmed by the organizers.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

insert into public.tournaments (owner_id, city_id, status, kind, content_lang, court_type, is_free, slug, title, summary, organizer_name, venue_name, venue_address, start_date, end_date, start_time, levels, categories, entry_fee, registration_status, registration_url, contact_email, registration_deadline, format, details)
select p.id, c.id, 'pending', 'community', 'bilingual', 'indoor', false,
  'backspin-final-showdown-2027',
  '2027 BackSpin Final Showdown Invitational',
  'Finale sur invitation de la série BackSpin Showdown 2027. Tournoi DUPR. / Invitational final of the 2027 BackSpin Showdown Series. DUPR tournament.',
  'BackSpin Fredericton',
  'BackSpin Fredericton',
  'Doak Road',
  '2027-12-03',
  '2027-12-05',
  null,
  array['all'],
  array['mens_doubles','womens_doubles','mixed_doubles'],
  null,
  'upcoming',
  null,
  'support@picklenb.ca',
  null,
  null,
  'Niveaux, catégories, heures et prix à confirmer par l''organisation.
Levels, categories, times and price to be confirmed by the organizers.

Annonce ajoutée par PickleNB à partir d''informations publiques. Vérifiez les détails auprès de l''organisation avant de vous déplacer. Vous êtes l''organisateur ? Écrivez à support@picklenb.ca pour la modifier, la retirer ou en prendre la gestion.

Listing added by PickleNB from public information. Check details with the organizers before you travel. Are you the organizer? Email support@picklenb.ca to edit it, remove it or take it over.'
from (select id from public.profiles where role = 'admin' order by created_at limit 1) p, public.cities c
where c.slug = 'fredericton'
on conflict (slug) do nothing;

select title, start_date, status from public.tournaments where status = 'pending' order by start_date;
