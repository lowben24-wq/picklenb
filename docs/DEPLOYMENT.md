# Mise en ligne de picklenb.ca

Ordre conseillé : Supabase → Resend → Cloudflare (DNS, Turnstile) → Vercel → domaine → premier admin →
Search Console. Compter environ une heure.

---

## 1. Supabase

1. Créer un projet sur <https://supabase.com> — région **Canada (Central)** si disponible, sinon US East.
   Noter l’URL du projet et la clé **anon** (Project Settings → API). Ne jamais copier la clé `service_role` dans le site.
2. **Migrations**, au choix :
   - *Sans outil* : SQL Editor → coller et exécuter les fichiers de `supabase/migrations/` **dans l’ordre** (01 → 07).
   - *Avec la CLI* :
     ```powershell
     npx supabase init          # crée supabase/config.toml, garde les migrations existantes
     npx supabase link --project-ref VOTRE_REF
     npx supabase db push
     ```
   Vérifier la tâche nocturne d’expiration : `select jobname, schedule from cron.job;` doit montrer
   `picklenb-expire-tournaments` et `picklenb-purge-old-data` (purge des IP hachées > 2 jours et du journal admin > 2 ans,
   promise dans la politique de confidentialité). Si `pg_cron` n’était pas activé, l’activer (Database → Extensions) puis relancer :
   `select cron.schedule('picklenb-expire-tournaments', '10 5 * * *', 'select public.expire_past_tournaments()');`
3. **Authentication → Sign In / Providers → Email** : activé, **Confirm email = ON**, longueur minimale du mot de passe 8.
4. **Authentication → URL Configuration**
   - Site URL : `https://picklenb.ca`
   - Redirect URLs : `https://picklenb.ca/**` et `http://localhost:3000/**`
     (indispensable : les liens des courriels utilisent ces adresses).
5. **Authentication → Emails → SMTP Settings** (le service intégré de Supabase n’envoie qu’aux membres de l’équipe) :
   Host `smtp.resend.com`, port `465`, user `resend`, password = clé API Resend, expéditeur `notifications@picklenb.ca`, nom `PickleNB`.
6. **Authentication → Emails → Templates** : coller `supabase/templates/confirm-signup.html` dans *Confirm signup*
   et `supabase/templates/reset-password.html` dans *Reset password* (le sujet bilingue est en commentaire en tête de fichier).
   Les courriels sont envoyés dans la langue choisie à l’inscription.
7. **Authentication → Attack Protection** : activer CAPTCHA → **Cloudflare Turnstile** → coller la clé secrète Turnstile (§ 3).
8. **Authentication → Multi-Factor** : TOTP activé (par défaut).
9. Sauvegardes : le forfait gratuit n’en a pas. Exporter régulièrement (`npx supabase db dump`) ou passer au forfait Pro.

## 2. Resend (courriels)

1. Créer un compte <https://resend.com>, ajouter le domaine `picklenb.ca`.
2. Ajouter dans Cloudflare DNS les enregistrements fournis (SPF/TXT, DKIM, MX de retour) **en mode DNS only (nuage gris)**.
3. Créer une clé API (*Sending access*, domaine picklenb.ca) → `RESEND_API_KEY` sur Vercel et mot de passe SMTP dans Supabase.
4. Recommandé : un enregistrement DMARC `_dmarc.picklenb.ca  TXT  "v=DMARC1; p=none; rua=mailto:support@picklenb.ca"`.

## 3. Cloudflare

1. Ajouter le site `picklenb.ca` (forfait Free) et remplacer les serveurs DNS chez le registraire du .ca par ceux de Cloudflare.
2. **Turnstile** → Add widget → domaines `picklenb.ca`, `localhost` → mode *Managed*.
   Clé de site → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ; clé secrète → `TURNSTILE_SECRET_KEY` (Vercel) **et** Supabase (§ 1.7).
3. **Web Analytics** → Add a site → `picklenb.ca` → copier le *token* du snippet → `NEXT_PUBLIC_CF_ANALYTICS_TOKEN`.
   (Le snippet est inséré par le site ; ne pas activer en plus l’injection automatique.)
4. SSL/TLS : mode **Full (strict)**.

## 4. Vercel (hébergement)

1. Pousser le dossier `picklenb/` dans un dépôt GitHub privé.
2. <https://vercel.com> → New Project → importer le dépôt (si le dépôt contient d’autres dossiers, *Root Directory* = `picklenb`).
3. Variables d’environnement (Production) : toutes celles de `.env.example`, avec `NEXT_PUBLIC_SITE_URL=https://picklenb.ca`.
4. Deploy. Les aperçus Vercel ont `robots.txt` en `Disallow: /` automatiquement (seul `picklenb.ca` est indexable).

## 5. Domaine picklenb.ca

Vercel → Project → Settings → Domains → ajouter `picklenb.ca` et `www.picklenb.ca` (redirigé vers l’apex).
Dans Cloudflare DNS, créer les enregistrements indiqués par Vercel (en général `A @ 76.76.21.21` et
`CNAME www cname.vercel-dns.com`) **en DNS only (nuage gris)** : Vercel gère le certificat et le CDN ;
un double proxy Cloudflare + Vercel complique le cache et les certificats sans bénéfice ici.

## 6. Premier administrateur (procédure sécurisée)

Le rôle admin ne peut être attribué **que** depuis le SQL Editor de Supabase (aucune route de l’application ne le permet).

1. Créer un compte normal sur le site et confirmer le courriel.
2. Supabase → SQL Editor :
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'votre-courriel@exemple.ca');
   ```
3. Se reconnecter, aller sur `/fr/admin` : le site demande d’enregistrer une application d’authentification (TOTP).
   Sans cette étape, le compte n’a **aucun** droit admin (la base exige une session `aal2`).
4. Pour retirer un admin : `update public.profiles set role = 'user' where id = '…';`

L’admin peut ensuite créer lui-même des annonces de lancement (avec des informations légitimes et vérifiables),
puis les approuver dans *À valider*.

## 7. Google Search Console

1. <https://search.google.com/search-console> → *Domaine* `picklenb.ca` → vérification par enregistrement TXT dans Cloudflare.
2. Soumettre `https://picklenb.ca/sitemap.xml`.
3. Le sitemap contient chaque URL en `en-CA` et `fr-CA` avec ses alternates hreflang ; les pages privées sont exclues
   (robots.txt + `noindex`).

## 8. Vérifications après déploiement

- [ ] Inscription → courriel reçu (dans la bonne langue) → lien → arrivée sur « Mon compte »
- [ ] Mot de passe oublié → courriel → nouveau mot de passe
- [ ] Créer une annonce de chaque type → courriel « annonce reçue » → visible dans *À valider*
- [ ] Approuver → courriel « annonce en ligne » → visible publiquement ; refuser → motif reçu
- [ ] Un 2ᵉ compte ne voit pas / ne peut pas modifier les annonces du 1ᵉʳ
- [ ] `/fr/admin` sans MFA → redirection vers l’enrôlement TOTP
- [ ] Signalement d’une annonce → visible dans *Signalements*
- [ ] Partage Facebook d’une fiche → titre, description, image corrects (outil *Sharing Debugger* de Meta)
- [ ] Test des données structurées d’un tournoi : <https://search.google.com/test/rich-results>

## 8 bis. Tests navigateur (Playwright)

```powershell
npm run e2e                                              # réutilise `npm run dev` (port 3000) ou le démarre
$env:E2E_BASE_URL="https://xxx.vercel.app"; npm run e2e  # contre un aperçu Vercel
```
Utilise le Chrome installé (aucun téléchargement). Les parcours connectés (sauvegarde du formulaire, compte) ne
tournent que si `E2E_EMAIL` / `E2E_PASSWORD` d’un **compte de test** (jamais admin) sont définis.

## 9. Coûts mensuels estimés (à vérifier, les grilles changent)

| Service | Forfait au lancement | Limites principales | Palier suivant |
|---|---|---|---|
| Supabase | Free — 0 $ | 500 Mo de base, 1 Go de stockage, 5 Go de bande passante, 50 000 utilisateurs actifs/mois ; **mise en pause après 7 jours sans activité** ; pas de sauvegarde | Pro ≈ 25 $ US/mois (sauvegardes quotidiennes, pas de pause) |
| Vercel | Hobby — 0 $ | Usage **non commercial** ; 100 Go de bande passante | Pro ≈ 20 $ US/mois |
| Resend | Free — 0 $ | 3 000 courriels/mois, 100/jour, 1 domaine | Pro ≈ 20 $ US/mois |
| Cloudflare | Free — 0 $ | DNS, Turnstile, Web Analytics inclus | — |
| Google Search Console | 0 $ | — | — |
| Domaine .ca | ≈ 15–30 $ CA/an | — | — |

**Lancement : ≈ 2 $ CA/mois** (le domaine). Quand le site générera des revenus (annonces payantes,
commanditaires), passer Vercel en Pro (le forfait Hobby interdit l’usage commercial) ; passer Supabase en Pro dès
que le site a des utilisateurs réguliers, pour les sauvegardes. Budget « confort » : ≈ 65 $ CA/mois.
Alternative sans coût fixe pour l’usage commercial : Cloudflare Workers via l’adaptateur OpenNext (plus de
configuration, à tester avant migration).

## 10. À faire avant l’ouverture au public

- Remplir `legal.operator` (et `legal.privacyOfficer` si différent) dans `src/config/site.ts` : la LPRPDE exige une
  personne responsable nommée. Puis faire relire les **Conditions** et la **Politique de confidentialité** (`src/content/pages.tsx`)
  par un juriste ; ces textes sont une base sérieuse, pas un avis juridique.
- La **liste des villes** (`…05_cities.sql`, 180 entrées) contient les 77 gouvernements locaux officiels depuis 2023
  (Règl. 2022-50), plus anciennes municipalités, communautés courantes et Premières Nations. Un admin peut corriger via le SQL Editor
  (`cities.is_active = false` pour masquer une entrée sans casser les annonces existantes).
- Créer la boîte `support@picklenb.ca` (ex. Cloudflare Email Routing, gratuit).
- Publier quelques annonces réelles et vérifiables avant d’annoncer le site.
