// Static page content (EN / FR). Edit freely. Legal pages are a plain-language
// starting point and should be reviewed before launch.
import { site, type Locale } from "@/config/site";

type Block = { h?: string; p: string[] };
type PageContent = { intro: string; blocks: Block[] };

const mail = site.contactEmail;
const L = site.legal;
// Until site.legal.operator is filled in, sentences stay correct without a name.
const runByEn = L.operator ? `is operated by ${L.operator}, ${L.location}` : `is operated from ${L.location}`;
const runByFr = L.operator ? `est exploité par ${L.operator}, au Nouveau-Brunswick (Canada)` : "est exploité depuis le Nouveau-Brunswick (Canada)";
const officerEn = L.privacyOfficer || L.operator || "the operator of PickleNB";
const officerFr = L.privacyOfficer || L.operator || "l’exploitant de PickleNB";
const updated = (l: Locale) =>
  new Intl.DateTimeFormat(l === "fr" ? "fr-CA" : "en-CA", { dateStyle: "long", timeZone: "UTC" }).format(new Date(L.updated));

const rec = Boolean(site.clarityId); // Microsoft Clarity configured

export const pages: Record<"about" | "contact" | "terms" | "privacy", Record<Locale, PageContent>> = {
  about: {
    en: {
      intro: "PickleNB brings New Brunswick’s pickleball tournaments, groups and clubs together in one simple place.",
      blocks: [
        { h: "Why PickleNB?", p: [
          "Pickleball information in New Brunswick is scattered across Facebook groups, posters and word of mouth. PickleNB makes it easy to find a game, a tournament or a club near you, in English or in French.",
          "Browsing is free and open to everyone, no account needed. Organizers can post their listings for free.",
        ] },
        { h: "How listings work", p: [
          "Every listing is reviewed by an administrator before it is published. Official tournaments are only listed as official after we check the proof of sanction provided by the organizer. A “Verified by PickleNB” badge means we checked the listing’s information; it is not an official sanction.",
          "Registration, payments and memberships are handled directly by the organizers.",
        ] },
        { h: "Independent", p: ["PickleNB is an independent website. It is not affiliated with Pickleball Canada or Pickleball New Brunswick."] },
      ],
    },
    fr: {
      intro: "PickleNB rassemble les tournois, groupes et clubs de pickleball du Nouveau-Brunswick en un seul endroit simple.",
      blocks: [
        { h: "Pourquoi PickleNB ?", p: [
          "L’information sur le pickleball au Nouveau-Brunswick est dispersée entre groupes Facebook, affiches et bouche-à-oreille. PickleNB permet de trouver facilement une partie, un tournoi ou un club près de chez vous, en français ou en anglais.",
          "La consultation est gratuite et ouverte à tous, sans compte. Les organisateurs publient leurs annonces gratuitement.",
        ] },
        { h: "Fonctionnement des annonces", p: [
          "Chaque annonce est vérifiée par un administrateur avant sa publication. Un tournoi n’est présenté comme officiel qu’après vérification de la preuve de sanction fournie par l’organisateur. Le badge « Vérifié par PickleNB » signifie que nous avons vérifié les informations de l’annonce ; ce n’est pas une sanction officielle.",
          "Les inscriptions, paiements et adhésions sont gérés directement par les organisateurs.",
        ] },
        { h: "Indépendant", p: ["PickleNB est un site indépendant. Il n’est affilié ni à Pickleball Canada ni à Pickleball Nouveau-Brunswick."] },
      ],
    },
  },
  contact: {
    en: {
      intro: `Questions, corrections or partnership ideas? Write to us at ${mail}.`,
      blocks: [
        { p: [
          "To report a problem with a specific listing, use the “Report this listing” link on its page: it reaches the administrators directly.",
          "For questions about a tournament, group or club, please contact its organizer using the details on the listing.",
        ] },
      ],
    },
    fr: {
      intro: `Questions, corrections ou idées de partenariat ? Écrivez-nous à ${mail}.`,
      blocks: [
        { p: [
          "Pour signaler un problème sur une annonce précise, utilisez le lien « Signaler cette annonce » sur sa page : il parvient directement aux administrateurs.",
          "Pour toute question sur un tournoi, un groupe ou un club, contactez son organisateur avec les coordonnées indiquées dans l’annonce.",
        ] },
      ],
    },
  },
  terms: {
    en: {
      intro: "By using PickleNB you agree to these terms. They are written to be short and clear.",
      blocks: [
        { h: "1. Who we are", p: [`PickleNB (${site.domain}) ${runByEn}. Contact: ${mail}.`] },
        { h: "2. The service", p: ["PickleNB is a free directory of pickleball tournaments, groups and clubs in New Brunswick. We do not organize events and we do not handle registrations or payments. Listings are shown in the language their author wrote them in; they are not translated."] },
        { h: "3. Your account", p: [
          `You must be at least ${L.minAge} years old to create an account. Browsing does not require an account.`,
          "You must provide a valid email address and keep your password secure. You are responsible for activity on your account. You can delete your account at any time from your account settings.",
        ] },
        { h: "4. Your listings", p: [
          "You may only post information that is accurate, lawful and that you are entitled to publish, for an activity that takes place in New Brunswick.",
          "Contact details you publish are visible to everyone: only publish details you agree to make public, and never someone else’s personal details without their permission.",
          "Images: only upload photos and logos you own or are allowed to use. Do not upload photos in which people can be identified without their consent (a parent’s or guardian’s consent for minors).",
          "You keep ownership of your content and grant PickleNB a free, non-exclusive licence to display it on the site and share it (for example on social media) to promote the listing. The licence ends when you delete the listing, except for copies already shared.",
          "Once a tournament has taken place, its page stays public in the “Past tournaments” archive. You can delete it at any time from your account.",
          "We may refuse, edit, unpublish or delete any listing, in particular if it is inaccurate, misleading, commercial spam, abusive, infringes someone’s rights or is not related to pickleball in New Brunswick.",
        ] },
        { h: "5. Official tournaments and verification", p: ["“Official tournament” means the organizer provided proof of sanction that we checked. “Verified by PickleNB” means we checked the information. Neither is a guarantee: always confirm details with the organizer."] },
        { h: "6. Responsibility", p: ["Events and activities are the sole responsibility of their organizers. Pickleball is a physical activity: take part at your own risk. PickleNB is provided “as is” and, to the extent permitted by law, is not liable for events, cancellations, injuries, payments or disputes between users and organizers, nor for the content of external sites linked from listings."] },
        { h: "7. Acceptable use", p: ["No scraping at scale, no automated account creation, no attempts to access other users’ data or to bypass security, and no misuse of the reporting tool. We may suspend or close accounts that break these rules."] },
        { h: "8. Reporting content", p: ["Anyone can report a listing with the “Report this listing” link, or by writing to " + mail + " (for example if a listing uses your photo or your personal details). We review reports promptly."] },
        { h: "9. Changes and law", p: ["We may update these terms; significant changes will be announced on the site and the date below will change. These terms are governed by the laws of New Brunswick and the federal laws of Canada that apply there."] },
        { h: "Last updated", p: [updated("en")] },
      ],
    },
    fr: {
      intro: "En utilisant PickleNB, vous acceptez les présentes conditions. Elles se veulent courtes et claires.",
      blocks: [
        { h: "1. Qui sommes-nous", p: [`PickleNB (${site.domain}) ${runByFr}. Contact : ${mail}.`] },
        { h: "2. Le service", p: ["PickleNB est un répertoire gratuit de tournois, groupes et clubs de pickleball au Nouveau-Brunswick. Nous n’organisons pas d’événements et ne gérons ni inscriptions ni paiements. Les annonces sont affichées dans la langue choisie par leur auteur ; elles ne sont pas traduites."] },
        { h: "3. Votre compte", p: [
          `Vous devez avoir au moins ${L.minAge} ans pour créer un compte. La consultation du site ne nécessite aucun compte.`,
          "Vous devez fournir une adresse courriel valide et protéger votre mot de passe. Vous êtes responsable de l’activité de votre compte. Vous pouvez supprimer votre compte à tout moment depuis vos paramètres.",
        ] },
        { h: "4. Vos annonces", p: [
          "Vous ne pouvez publier que des informations exactes, légales et que vous avez le droit de diffuser, pour une activité qui a lieu au Nouveau-Brunswick.",
          "Les coordonnées que vous publiez sont visibles par tous : ne publiez que celles que vous acceptez de rendre publiques, et jamais celles d’une autre personne sans son accord.",
          "Images : ne téléversez que des photos et logos qui vous appartiennent ou que vous avez le droit d’utiliser. Ne téléversez pas de photos où des personnes sont reconnaissables sans leur consentement (celui d’un parent ou tuteur pour les mineurs).",
          "Vous restez propriétaire de votre contenu et accordez à PickleNB une licence gratuite et non exclusive pour l’afficher sur le site et le partager (par exemple sur les réseaux sociaux) afin de promouvoir l’annonce. La licence prend fin à la suppression de l’annonce, sauf pour les partages déjà effectués.",
          "Une fois le tournoi passé, sa page reste publique dans l’archive « Tournois passés ». Vous pouvez la supprimer à tout moment depuis votre compte.",
          "Nous pouvons refuser, modifier, dépublier ou supprimer toute annonce, notamment si elle est inexacte, trompeuse, publicitaire, abusive, porte atteinte aux droits d’autrui ou n’a pas de lien avec le pickleball au Nouveau-Brunswick.",
        ] },
        { h: "5. Tournois officiels et vérification", p: ["« Tournoi officiel » signifie que l’organisateur a fourni une preuve de sanction que nous avons vérifiée. « Vérifié par PickleNB » signifie que nous avons vérifié les informations. Ni l’un ni l’autre n’est une garantie : confirmez toujours les détails auprès de l’organisateur."] },
        { h: "6. Responsabilité", p: ["Les événements et activités relèvent de la seule responsabilité de leurs organisateurs. Le pickleball est une activité physique : vous y participez à vos propres risques. PickleNB est fourni « tel quel » et, dans les limites permises par la loi, n’est pas responsable des événements, annulations, blessures, paiements ou litiges entre utilisateurs et organisateurs, ni du contenu des sites externes liés depuis les annonces."] },
        { h: "7. Utilisation acceptable", p: ["Pas d’extraction massive de données, pas de création automatisée de comptes, aucune tentative d’accès aux données d’autres utilisateurs ou de contournement de la sécurité, ni d’abus de l’outil de signalement. Nous pouvons suspendre ou fermer les comptes qui enfreignent ces règles."] },
        { h: "8. Signaler un contenu", p: ["Tout le monde peut signaler une annonce avec le lien « Signaler cette annonce » ou en écrivant à " + mail + " (par exemple si une annonce utilise votre photo ou vos coordonnées). Nous traitons les signalements rapidement."] },
        { h: "9. Modifications et droit applicable", p: ["Nous pouvons modifier ces conditions ; les changements importants seront annoncés sur le site et la date ci-dessous sera mise à jour. Ces conditions sont régies par les lois du Nouveau-Brunswick et les lois fédérales du Canada qui s’y appliquent."] },
        { h: "Dernière mise à jour", p: [updated("fr")] },
      ],
    },
  },
  privacy: {
    en: {
      intro: "We collect as little personal information as possible. " + (rec ? "No ads, no visit recording without your consent, no data sold." : "No ads, no tracking cookies, no data sold."),
      blocks: [
        { h: "Who is responsible", p: [`PickleNB ${runByEn}. The person accountable for your personal information is ${officerEn}, reachable at ${mail}. We follow Canada’s Personal Information Protection and Electronic Documents Act (PIPEDA).`] },
        { h: "What we collect", p: [
          "Account: display name, email address, password (stored hashed by our authentication provider, never readable by us), optional city, preferred language and the date you accepted the terms.",
          "Listings: the information you choose to publish, including any public contact details and images. Images are re-encoded in your browser before upload, which removes hidden metadata such as GPS location.",
          "Statistics: anonymous, aggregated daily counts of listing views and link clicks. No IP address or identifier is stored with them.",
          "Security: to limit abuse, a one-way hash of your IP address is kept for at most 2 days. Cloudflare Turnstile checks that forms are used by a person.",
          "Website analytics: Cloudflare Web Analytics measures visits without cookies or fingerprinting. We also count unique visitors ourselves: your browser only remembers the date of its last visit, and we store only daily totals, never an IP address or identifier.",
        ] },
        { h: "What we don’t collect", p: ["No home address, phone number, date of birth or payment card is required to create an account. Accounts are for people aged " + L.minAge + " and over."] },
        { h: "Why we use it (and your consent)", p: ["To run your account, publish and moderate listings, send essential emails (account confirmation, password reset, listing status) and protect the site against abuse. You consent by creating an account and publishing listings; you can withdraw consent by deleting them. We do not send newsletters, show ads, or sell or rent your data."] },
        { h: "Cookies and local storage", p: ["" + (rec ? "Unless you accept Microsoft Clarity (see below), we" : "We") + " only use cookies that the site needs: your sign-in session (only if you sign in) and your language choice. The listing form keeps a copy of what you type in your own browser (local storage) so it is not lost; it never leaves your device, is removed once the listing is saved, and expires after 14 days. Your browser also stores the date of your last visit, used only for the anonymous visitor count above." + (rec ? " No advertising cookies." : " No advertising or tracking cookies.")] },
        ...(rec ? [{ h: "Microsoft Clarity, only if you accept", p: ["If you accept, Microsoft Clarity records how you use our public pages: clicks, scrolling, mouse movements, pages viewed, and technical information such as your browser, device and approximate location (from your IP address). We see click maps and recordings of visits, and use them only to improve the site. What you type in forms is masked.", "Clarity uses two cookies (_clck and _clsk) to recognize your browser and link the pages of a visit, and Microsoft sets one on its own domain (CLID). We turn off its advertising cookies. Nothing is recorded on the sign-in, account, search or administration pages. Microsoft processes this data, including outside Canada, under its own privacy statement (microsoft.com/privacy/privacystatement); recordings are generally kept for 30 days, and some data for up to 9 months. If you decline, nothing is sent to Microsoft. You can change your choice at any time with the button at the bottom of this page."] }] : []),
        { h: "Who else processes it", p: ["Supabase (database, authentication, image storage), Vercel (hosting), Resend (transactional email) and Cloudflare (DNS, security, analytics). These providers may store or process data outside Canada, mainly in the United States, where it may be accessible to authorities under local law. They are bound by contract to protect it."] },
        { h: "Security", p: ["Data is encrypted in transit, access rules are enforced by the database itself, administrators must use two-factor authentication, and every administrative change is logged. If a breach creates a real risk of significant harm, we will notify you and the Office of the Privacy Commissioner of Canada."] },
        { h: "Retention", p: ["Account data is kept until you delete your account. Published listings stay online until you delete them; past tournaments remain public in the archive. Deleting your account deletes your profile, listings and images. Administrative logs are kept for security for up to 2 years."] },
        { h: "Your rights", p: ["You can view, correct and delete your information at any time from your account settings. For any other request (access to what we hold, correction, questions), write to " + mail + "; we answer within 30 days. If you are not satisfied, you may complain to the Office of the Privacy Commissioner of Canada (priv.gc.ca)."] },
        { h: "Last updated", p: [updated("en")] },
      ],
    },
    fr: {
      intro: "Nous recueillons le moins de renseignements personnels possible. " + (rec ? "Pas de publicité, pas d’enregistrement de visite sans votre accord, aucune donnée vendue." : "Pas de publicité, pas de cookies de suivi, aucune donnée vendue."),
      blocks: [
        { h: "Responsable", p: [`PickleNB ${runByFr}. La personne responsable de vos renseignements personnels est ${officerFr}, joignable à ${mail}. Nous respectons la Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE).`] },
        { h: "Ce que nous recueillons", p: [
          "Compte : nom d’affichage, adresse courriel, mot de passe (stocké haché par notre fournisseur d’authentification, jamais lisible par nous), ville facultative, langue préférée et date d’acceptation des conditions.",
          "Annonces : les informations que vous choisissez de publier, y compris les coordonnées publiques et les images. Les images sont ré-encodées dans votre navigateur avant l’envoi, ce qui supprime les métadonnées cachées comme la position GPS.",
          "Statistiques : nombres quotidiens anonymes et agrégés de consultations d’annonces et de clics sur les liens. Aucune adresse IP ni identifiant n’y est associé.",
          "Sécurité : pour limiter les abus, une empreinte irréversible (hachage) de votre adresse IP est conservée 2 jours au plus. Cloudflare Turnstile vérifie que les formulaires sont utilisés par une personne.",
          "Mesure d’audience : Cloudflare Web Analytics mesure les visites sans cookies ni empreinte numérique. Nous comptons aussi nous-mêmes les visiteurs uniques : votre navigateur retient seulement la date de sa dernière visite, et nous ne conservons que des totaux par jour, jamais d’adresse IP ni d’identifiant.",
        ] },
        { h: "Ce que nous ne recueillons pas", p: ["Aucune adresse personnelle, aucun numéro de téléphone, aucune date de naissance ni carte bancaire n’est demandé pour créer un compte. Les comptes sont réservés aux personnes de " + L.minAge + " ans et plus."] },
        { h: "Pourquoi (et votre consentement)", p: ["Faire fonctionner votre compte, publier et modérer les annonces, envoyer les courriels essentiels (confirmation du compte, réinitialisation du mot de passe, statut des annonces) et protéger le site contre les abus. Vous consentez en créant un compte et en publiant des annonces ; vous pouvez retirer ce consentement en les supprimant. Nous n’envoyons pas d’infolettre, n’affichons pas de publicité et ne vendons ni ne louons vos données."] },
        { h: "Cookies et stockage local", p: ["" + (rec ? "Sauf si vous acceptez Microsoft Clarity (voir ci-dessous), nous" : "Nous") + " n’utilisons que les cookies nécessaires au site : votre session de connexion (seulement si vous vous connectez) et votre choix de langue. Le formulaire d’annonce garde une copie de votre saisie dans votre propre navigateur (stockage local) pour qu’elle ne soit pas perdue ; elle ne quitte jamais votre appareil, est effacée une fois l’annonce enregistrée et expire après 14 jours. Votre navigateur garde aussi la date de votre dernière visite, qui sert uniquement au décompte anonyme des visiteurs." + (rec ? " Aucun cookie publicitaire." : " Aucun cookie publicitaire ou de suivi.")] },
        ...(rec ? [{ h: "Microsoft Clarity, seulement si vous acceptez", p: ["Si vous acceptez, Microsoft Clarity enregistre votre utilisation de nos pages publiques : clics, défilement, mouvements de la souris, pages vues et informations techniques comme votre navigateur, votre appareil et votre emplacement approximatif (d’après votre adresse IP). Nous voyons des cartes de clics et des enregistrements de visites, et nous nous en servons uniquement pour améliorer le site. Ce que vous tapez dans les formulaires est masqué.", "Clarity utilise deux cookies (_clck et _clsk) pour reconnaître votre navigateur et relier les pages d’une même visite, et Microsoft en dépose un sur son propre domaine (CLID). Nous désactivons ses cookies publicitaires. Rien n’est enregistré sur les pages de connexion, de compte, de recherche ou d’administration. Microsoft traite ces données, y compris hors du Canada, selon sa propre déclaration de confidentialité (microsoft.com/privacy/privacystatement) ; les enregistrements sont généralement conservés 30 jours, et certaines données jusqu’à 9 mois. Si vous refusez, rien n’est envoyé à Microsoft. Vous pouvez changer d’avis à tout moment avec le bouton au bas de cette page."] }] : []),
        { h: "Fournisseurs", p: ["Supabase (base de données, authentification, stockage des images), Vercel (hébergement), Resend (courriels transactionnels) et Cloudflare (DNS, sécurité, mesure d’audience). Ces fournisseurs peuvent stocker ou traiter des données hors du Canada, principalement aux États-Unis, où elles peuvent être accessibles aux autorités en vertu des lois locales. Ils sont tenus par contrat de les protéger."] },
        { h: "Sécurité", p: ["Les données sont chiffrées en transit, les règles d’accès sont appliquées par la base de données elle-même, les administrateurs doivent utiliser l’authentification à deux facteurs et chaque modification administrative est journalisée. En cas d’atteinte présentant un risque réel de préjudice grave, nous vous aviserons, ainsi que le Commissariat à la protection de la vie privée du Canada."] },
        { h: "Conservation", p: ["Les données du compte sont conservées jusqu’à sa suppression. Les annonces publiées restent en ligne jusqu’à ce que vous les supprimiez ; les tournois passés restent publics dans l’archive. La suppression du compte efface votre profil, vos annonces et vos images. Les journaux administratifs sont conservés jusqu’à 2 ans à des fins de sécurité."] },
        { h: "Vos droits", p: ["Vous pouvez consulter, corriger et supprimer vos informations à tout moment depuis vos paramètres. Pour toute autre demande (accès aux données détenues, rectification, questions), écrivez à " + mail + " ; nous répondons sous 30 jours. Si vous n’êtes pas satisfait, vous pouvez porter plainte auprès du Commissariat à la protection de la vie privée du Canada (priv.gc.ca)."] },
        { h: "Dernière mise à jour", p: [updated("fr")] },
      ],
    },
  },
};
