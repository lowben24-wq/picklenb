# PickleNB — picklenb.ca

*Find. Connect. Play.* · *Trouvez. Connectez. Jouez.*

Plateforme bilingue (FR/EN) qui réunit les tournois, groupes et clubs de pickleball du Nouveau-Brunswick.
Consultation publique et gratuite ; un compte sert seulement à publier.

> Site indépendant, non affilié à Pickleball Canada ni à Pickleball Nouveau-Brunswick.

---

## 1. Architecture

| Rôle | Choix | Pourquoi |
|---|---|---|
| Application | Next.js 16 (App Router) + TypeScript | Rendu serveur / ISR pour le SEO, Server Actions pour les formulaires |
| UI | Tailwind CSS 4, composants maison | Peu de composants : pas besoin de shadcn/ui |
| Données | Supabase PostgreSQL + **RLS** | Les permissions vivent dans la base, pas dans le frontend |
| Auth | Supabase Auth (courriel + mot de passe, TOTP pour admins) | Vérification du courriel, MFA, réinitialisation inclus |
| Images | Supabase Storage (bucket public `listing-images`) | Images ré-encodées en WebP dans le navigateur (EXIF supprimé) |
| Courriels | Resend (API HTTP + SMTP pour Supabase Auth) | Gratuit jusqu’à 3 000 courriels/mois |
| Anti-bot | Cloudflare Turnstile | Connexion, inscription, mot de passe oublié, signalement |
| Analytics | Cloudflare Web Analytics + stats internes agrégées | Sans cookies ni fingerprinting |
| Cartes de clics | Microsoft Clarity (`clarityId` dans `src/config/site.ts`) | Seulement après accord du visiteur, pages publiques |
| Hébergement | Vercel (Hobby au lancement) + DNS Cloudflare | Voir docs/DEPLOYMENT.md § 9 (usage commercial, coûts) |

**L’application n’utilise jamais la clé `service_role`.** Toutes les opérations passent par la clé publique
`anon` + la session de l’utilisateur ; RLS, triggers et fonctions `SECURITY DEFINER` font respecter les règles.

### Pages

```
/                         → redirige vers /fr ou /en (cookie, puis langue du navigateur)
/{fr|en}                  Accueil : recherche, 4 sections, prochains tournois, groupes récents, appel à l’action
/{l}/tournaments/official     Tournois officiels (liste + filtres)
/{l}/tournaments/community    Tournois communautaires
/{l}/tournaments/{slug}       Fiche tournoi (JSON-LD SportsEvent)
/{l}/groups, /{l}/groups/{slug}
/{l}/clubs,  /{l}/clubs/{slug}            (JSON-LD SportsClub)
/{l}/cities/{slug}        Page ville — existe seulement à partir de 3 annonces (site.cityPageMinListings)
/{l}/search?q=            Recherche (noindex)
/{l}/create               Choix du type d’annonce (4 cartes)
/{l}/create/{official|community|group|club}   Formulaire (connexion requise) + aperçu
/{l}/account              Mes annonces (statut, vues, clics, modifier, dupliquer, annuler, supprimer)
/{l}/account/settings     Profil, langue, mot de passe, suppression du compte
/{l}/account/edit/{type}/{id}
/{l}/sign-in | sign-up | forgot-password | reset-password | check-email
/{l}/mfa                  Enrôlement / vérification TOTP des administrateurs
/{l}/admin                Tableau de bord, file de validation, annonces, signalements, utilisateurs, historique
/{l}/about | contact | terms | privacy
/auth/confirm             Liens des courriels Supabase · /auth/signout (POST)
/sitemap.xml · /robots.txt · /og (image de partage par défaut)
```

### Base de données (`supabase/migrations/`)

| Fichier | Contenu |
|---|---|
| `…01_core.sql` | Enums, tables `cities`, `profiles`, `tournaments`, `play_groups`, `clubs`, `reports`, `listing_views`, `audit_logs`, `rate_limits`, contraintes CHECK (URL http(s) uniquement, longueurs, contact obligatoire, sanction obligatoire pour un tournoi officiel…) |
| `…02_security.sql` | `is_admin()` (rôle admin **et** session MFA `aal2`), création du profil à l’inscription, triggers de garde, journal d’audit automatique, politiques RLS |
| `…03_functions.sql` | Limitation de débit, compteur de vues/clics anonyme, expiration des tournois (pg_cron quotidien), suppression de compte, RPC admin (stats, utilisateurs) |
| `…04_storage.sql` | Bucket d’images (2 Mo, webp/jpeg/png) ; chaque utilisateur n’écrit que dans son dossier |
| `…06_search_past.sql` | Recherche sans accents (`search_text`), tournois passés publics (archive), purge automatique des données |
| `…07_site_visits.sql` | Compteur anonyme de visiteurs uniques (jour, 7 j, 30 j, total) pour le tableau de bord admin : aucun cookie, IP ni identifiant |
| `…12_all_time_and_unconfirmed.sql` | Totaux et historique depuis l’ouverture du site, liste des comptes non confirmés (admin + MFA) |
| `…05_cities.sql` | 180 entrées : les 77 gouvernements locaux officiels depuis 2023 (Règl. 2022-50), anciennes municipalités et communautés courantes, Premières Nations |

Toutes les annonces partagent la même « enveloppe » : `id`, `owner_id`, `slug`, `status`, `content_lang`,
`created_at`, `updated_at`, `published_at`, `submitted_at`, `verified`, `rejection_reason`, `featured_until`.
Les tournois officiels et communautaires sont dans **une seule table** (`kind = official | community`).
La table des groupes s’appelle `play_groups` (« groups » est un mot réservé gênant en SQL).

**Règles appliquées par la base (pas seulement par l’interface)**

- Public : ne voit que les annonces `published`.
- Propriétaire : crée, modifie, annule, supprime ses annonces ; ne peut **jamais** publier, vérifier, mettre en avant
  ni toucher aux champs de modération (le trigger les rétablit).
- Modification importante d’une annonce publiée → retour automatique en `pending`. Changements mineurs
  (statut des inscriptions, accepte de nouveaux membres, nombre de membres) → reste publiée.
- Modifier la sanction d’un tournoi officiel annule sa vérification.
- Un tournoi officiel ne peut pas être publié sans `sanction_verified = true` ; un refus exige un motif.
- Admin = `profiles.role = 'admin'` **et** session MFA. Sans MFA, un compte admin n’a aucun droit supplémentaire.
- Chaque écriture faite par un admin est journalisée dans `audit_logs` par trigger (non modifiable via l’API).
- Les tournois passés quittent les listes « à venir » immédiatement, passent en `expired` chaque nuit et restent publics dans `/{l}/tournaments/past` (SEO).

### Simplifications retenues (sans impact sur la sécurité)

- **Pas de bibliothèque i18n** : deux dictionnaires typés (`src/i18n/en.ts`, `fr.ts`) et un préfixe `/fr` `/en`.
  Les segments d’URL restent en anglais dans les deux langues (`/fr/groups`) : une seule route, hreflang simple.
- **Pas de shadcn/ui, pas de zod** : une quinzaine de composants et un validateur serveur de 200 lignes.
- **Pas de Redis** : la limitation de débit est une table Postgres.
- **Pas de clé service_role** : suppression de compte et outils admin passent par des fonctions SQL contrôlées.
- **En-tête public statique** : l’état « connecté » est lu côté navigateur, ce qui garde les pages publiques en cache (ISR).
- **Statistiques internes agrégées par jour** (pas d’IP, pas de cookie). Les visites du site viennent de Cloudflare ;
  le tableau de bord admin renvoie vers Cloudflare et Search Console plutôt que d’afficher des chiffres inventés.
- **Contact** : une adresse courriel (pas de formulaire → pas de spam à gérer).
- **Brouillons** : un brouillon doit être complet (les mêmes contraintes que l’annonce finale).

---

## 2. Installation locale

Prérequis : Node.js 20.9+ et un projet Supabase (gratuit).

```powershell
cd picklenb
npm install
Copy-Item .env.example .env.local   # puis remplir les valeurs Supabase
npm run dev                          # http://localhost:3000
```

Sans variables Supabase, le site démarre quand même (listes vides) : pratique pour travailler le design.

```powershell
npm test          # 28 tests de sécurité de la base (RLS, IDOR, MFA, audit…) sur PostgreSQL en mémoire
npm run typecheck
npm run e2e       # 24 tests navigateur Playwright (desktop + mobile), voir docs/DEPLOYMENT.md
npm run build
```

Les paramètres globaux (nom, devise, courriel de contact, couleurs, réseaux sociaux, liens analytics,
seuil des pages villes) sont tous dans **`src/config/site.ts`**. Les textes sont dans `src/i18n/` et
`src/content/pages.tsx` (pages À propos, Contact, Conditions, Confidentialité).

La mise en ligne pas à pas (Supabase, Resend, Cloudflare, Vercel, domaine, premier admin) est dans
**[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

---

## 3. Variables d’environnement

Voir [.env.example](.env.example). Seules les variables `NEXT_PUBLIC_*` sont envoyées au navigateur.

| Variable | Obligatoire | Rôle |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | oui | `https://picklenb.ca` en production (canonical, sitemap, liens des courriels) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | oui | Projet Supabase (clé publique) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | prod | Anti-bot (vide = désactivé en dev) |
| `RESEND_API_KEY`, `EMAIL_FROM` | prod | Courriels de statut des annonces (vide = affichés dans la console) |
| `ADMIN_NOTIFY_EMAIL` | non | Destinataire des alertes « nouvelle annonce à valider » (vide = `contactEmail` de `site.ts`) |
| `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` | non | Cloudflare Web Analytics |
| `RATE_LIMIT_SALT` | prod | Sel pour hacher les IP dans la limitation de débit |

---

## 4. Monétisation future (non implémentée)

Prévu dans le modèle, sans rien activer : `featured_until` (annonce mise en avant / sponsorisée, réservée aux
admins), `verified` (badge club), statistiques par annonce (`listing_views`). Les futurs frais de publication
seraient une table `orders` séparée, à ne pas confondre avec `entry_fee` (prix d’inscription au tournoi).
Aucun Stripe, abonnement ni paiement dans cette version.

## 5. Hors périmètre V1

Application native, messagerie, réseau social, classements, résultats, tableaux, intégration DUPR,
paiements, réservations, inscription intégrée, IA, notifications push, carte interactive, abonnements.
