// Guides (EN / FR). Text supports **bold** and [links](/path); site paths get the locale prefix.
// Keep facts general and checkable: no venue, price or schedule that is not on the site itself.
import type { Locale } from "@/config/site";

export type GuideBlock = {
  h?: string;
  p?: string[];
  ul?: string[];
  ol?: string[];
  /** Live content from the site, rendered after the text above. */
  widget?: "cities" | "calendar";
  /** Paragraphs after the widget. */
  after?: string[];
};
export interface GuideText {
  title: string;
  description: string;
  intro: string;
  blocks: GuideBlock[];
  faq?: { q: string; a: string }[];
}
export interface Guide {
  slug: string;
  published: string;
  updated: string;
  readMin: number;
  en: GuideText;
  fr: GuideText;
}

export const guideLabels: Record<Locale, {
  indexTitle: string; indexIntro: string; home: string; breadcrumb: string; faq: string; others: string;
  readTime: (n: number) => string; updated: (d: string) => string; past: string; noTournaments: string;
  ctaTitle: string; ctaText: string; ctaGroups: string; ctaTournaments: string;
}> = {
  fr: {
    indexTitle: "Guides pickleball",
    indexIntro: "Des guides simples pour commencer, comprendre les règles et trouver où jouer au pickleball au Nouveau-Brunswick.",
    home: "Accueil",
    breadcrumb: "Fil d’Ariane",
    faq: "Questions fréquentes",
    others: "Autres guides",
    readTime: (n) => `${n} min de lecture`,
    updated: (d) => `Mis à jour le ${d}`,
    past: "Terminé",
    noTournaments: "Aucun tournoi annoncé pour l’instant. Revenez bientôt !",
    ctaTitle: "Prêt à jouer ?",
    ctaText: "Trouvez un groupe près de chez vous ou votre prochain tournoi au Nouveau-Brunswick.",
    ctaGroups: "Trouver un groupe",
    ctaTournaments: "Voir les tournois",
  },
  en: {
    indexTitle: "Pickleball guides",
    indexIntro: "Simple guides to get started, understand the rules and find where to play pickleball in New Brunswick.",
    home: "Home",
    breadcrumb: "Breadcrumb",
    faq: "Frequently asked questions",
    others: "More guides",
    readTime: (n) => `${n} min read`,
    updated: (d) => `Updated ${d}`,
    past: "Past",
    noTournaments: "No tournaments announced yet. Check back soon!",
    ctaTitle: "Ready to play?",
    ctaText: "Find a group near you or your next tournament in New Brunswick.",
    ctaGroups: "Find a group",
    ctaTournaments: "See tournaments",
  },
};

export const guides: Guide[] = [
  // ---------------------------------------------------------------------------
  {
    slug: "where-to-play-pickleball-new-brunswick",
    published: "2026-12-09",
    updated: "2026-12-09",
    readMin: 6,
    fr: {
      title: "Où jouer au pickleball au Nouveau-Brunswick",
      description: "Où jouer au pickleball à Moncton, Dieppe, Riverview, Fredericton, Saint John, Miramichi et Edmundston : clubs, jeu libre et terrains extérieurs.",
      intro: "Le pickleball grandit vite au Nouveau-Brunswick, mais l’information est souvent dispersée entre groupes Facebook, affiches et bouche-à-oreille. Voici comment trouver un endroit où jouer près de chez vous, que vous soyez débutant ou joueur expérimenté.",
      blocks: [
        { h: "Les villes où ça bouge", p: ["Voici les villes du Nouveau-Brunswick qui ont déjà plusieurs annonces sur PickleNB. Chaque page regroupe les tournois, groupes et clubs de la ville."], widget: "cities",
          after: ["Votre ville n’y est pas encore ? Consultez toutes les [annonces de clubs](/clubs) et de [groupes](/groups), ou utilisez le filtre par ville sur chaque liste."] },
        { h: "Ville par ville", p: ["Voici les principaux endroits où jouer dans les plus grandes villes, vérifiés sur les sites des villes, des clubs et de Pickleball Nouveau-Brunswick (décembre 2026). Les horaires et les tarifs changent souvent : confirmez auprès de l’endroit avant d’y aller."] },
        { h: "Moncton", ul: [
          "**Southeast Pickleball Sud-Est** (80, avenue Lockhart, dans l’ancien bâtiment de Curl Moncton) : 6 terrains intérieurs, club avec adhésion.",
          "**Terrains extérieurs** : l’été, la [Ville de Moncton](https://moncton.ca/pickleball) prête des filets dans 4 parcs : Candlewood (90, promenade Candlewood), Lewisville (45, promenade Glenmoor), East End (35, rue Fergus) et Alexander (95, rue Humphrey). Il faut s’inscrire auprès de la Ville pour obtenir le code des cabanons. Les filets sont retirés pour l’hiver, à la mi-novembre.",
        ] },
        { h: "Dieppe", ul: [
          "[Rally House Pickleball](https://rallyhousepickleball.ca) (102, rue Englehart) : 10 terrains intérieurs, jeu libre, cours pour débutants, cliniques, location de raquettes et boutique. Les non-membres peuvent réserver un terrain 24 heures à l’avance.",
        ] },
        { h: "Riverview", ul: [
          "Selon la [Ville de Riverview](https://www.townofriverview.ca/parks-and-recreation/sports-fields-and-courts?sport=114), la ville compte 2 terrains dédiés au pickleball, 2 terrains partagés avec le tennis et 4 terrains partagés avec le basketball et le hockey.",
        ] },
        { h: "Fredericton", ul: [
          "**Fredericton Pickleball Club** : fondé en 2015, plus de 400 membres et plusieurs sites dans la ville. L’adhésion au club est nécessaire pour jouer à ses sessions.",
          "**Willie O’Ree Place** : 6 terrains extérieurs accessibles, ouverts en 2024.",
          "**Nashwaaksis Fieldhouse** (324, avenue Fulton) : centre municipal intérieur avec des terrains de pickleball et du jeu libre au programme. Voir la [page de la Ville](https://www.fredericton.ca/node/3513) pour l’horaire et les tarifs.",
        ] },
        { h: "Saint John", ul: [
          "**UNB Saint John** : pickleball communautaire d’octobre à mars, tous niveaux. Une inscription à Pickleball Canada est demandée pour l’assurance.",
        ] },
        { h: "Miramichi", ul: [
          "La Ville a aménagé les terrains de **Golden Hawk**, de **Gretna Green** et de **Nordin**, et réserve des heures pour le pickleball dans ses installations intérieures.",
          "Le **Miramichi Pickleball Club** publie les endroits et les horaires sur sa page Facebook.",
        ] },
        { h: "Edmundston", ul: [
          "**Pavillon sportif** (55, rue du 15 Août) : terrains intérieurs, adhésion au Pavillon requise.",
          "**Parc Richelieu** : terrains extérieurs.",
        ] },
        { h: "Les 4 façons de jouer", ul: [
          "**Les clubs et centres de pickleball** : terrains intérieurs, réservation, cours, ligues. C’est l’option la plus simple l’hiver. Voir les [clubs](/clubs).",
          "**Le jeu libre (« open play » ou « drop-in »)** : vous arrivez, vous mettez votre raquette dans la file, et vous jouez avec les gens présents. Souvent organisé par les centres communautaires et les villes, pour quelques dollars.",
          "**Les groupes de joueurs** : des joueurs qui se réunissent chaque semaine et cherchent du monde. Idéal pour trouver des partenaires de votre niveau. Voir les [groupes](/groups).",
          "**Les terrains extérieurs** : de plus en plus de municipalités tracent des lignes de pickleball sur des terrains de tennis ou construisent des terrains dédiés. La saison va en général de mai à octobre.",
        ] },
        { h: "Comment trouver du jeu près de chez vous", ol: [
          "Commencez par la page de votre ville sur PickleNB, ou par les listes de [groupes](/groups) et de [clubs](/clubs).",
          "Consultez la page loisirs de votre municipalité : beaucoup d’horaires de jeu libre au gymnase y sont publiés.",
          "Appelez votre centre communautaire, votre YMCA ou votre aréna local et demandez s’il y a du pickleball.",
          "Allez à une session de jeu libre et parlez aux joueurs : ils connaissent toujours les autres endroits où jouer.",
        ] },
        { h: "Intérieur ou extérieur ?", p: [
          "L’hiver, au Nouveau-Brunswick, le jeu se passe surtout à l’intérieur : gymnases d’écoles, centres communautaires et clubs privés. Dès le printemps, les terrains extérieurs prennent le relais.",
          "Attention à la balle : les balles d’intérieur ont moins de trous, plus gros, et sont plus légères. Les balles d’extérieur ont plus de petits trous et résistent mieux au vent. Demandez sur place laquelle est utilisée.",
        ] },
        { h: "Vous organisez du pickleball ?", p: ["Si vous gérez un club, un groupe ou des sessions de jeu libre, [publiez votre annonce gratuitement](/create) sur PickleNB. Plus il y a d’annonces, plus il est facile pour les nouveaux joueurs de vous trouver."] },
      ],
      faq: [
        { q: "Où jouer au pickleball gratuitement au Nouveau-Brunswick ?", a: "Les terrains extérieurs municipaux sont souvent gratuits en été. À l’intérieur, le jeu libre coûte en général quelques dollars par session. Les listes de [groupes](/groups) indiquent si une activité est gratuite." },
        { q: "Faut-il être membre d’un club pour jouer ?", a: "Non. Le jeu libre et beaucoup de groupes sont ouverts à tous, sans adhésion. Les clubs offrent souvent un tarif à la séance en plus de l’abonnement." },
        { q: "Comment trouver des joueurs de mon niveau ?", a: "Les [groupes](/groups) sur PickleNB indiquent leur niveau (débutant, 3.0, 3.5, etc.). Vous pouvez filtrer la liste par niveau et par ville." },
      ],
    },
    en: {
      title: "Where to play pickleball in New Brunswick",
      description: "Where to play pickleball in Moncton, Dieppe, Riverview, Fredericton, Saint John, Miramichi and Edmundston: clubs, open play and outdoor courts.",
      intro: "Pickleball is growing fast in New Brunswick, but the information is often scattered across Facebook groups, posters and word of mouth. Here is how to find a place to play near you, whether you are a beginner or an experienced player.",
      blocks: [
        { h: "Where the action is", p: ["These New Brunswick cities already have several listings on PickleNB. Each page brings together the city’s tournaments, groups and clubs."], widget: "cities",
          after: ["Your city isn’t there yet? Browse all [clubs](/clubs) and [groups](/groups), or use the city filter on each list."] },
        { h: "City by city", p: ["Here are the main places to play in the largest cities, checked against the websites of the cities, the clubs and Pickleball New Brunswick (December 2026). Schedules and fees change often: confirm with the venue before you go."] },
        { h: "Moncton", ul: [
          "**Southeast Pickleball Sud-Est** (80 Lockhart Avenue, in the former Curl Moncton building): 6 indoor courts, membership club.",
          "**Outdoor courts**: in summer, the [City of Moncton](https://moncton.ca/pickleball) lends nets at 4 parks: Candlewood (90 Candlewood Dr.), Lewisville (45 Glenmoor Dr.), East End (35 Fergus St.) and Alexander (95 Humphrey St.). Residents register with the City to get the hut lock code. Nets are removed for winter in mid-November.",
        ] },
        { h: "Dieppe", ul: [
          "[Rally House Pickleball](https://rallyhousepickleball.ca) (102 Englehart Street): 10 indoor courts, open play, learn-to-play sessions, clinics, paddle rentals and a pro shop. Non-members can book a court 24 hours in advance.",
        ] },
        { h: "Riverview", ul: [
          "According to the [Town of Riverview](https://www.townofriverview.ca/parks-and-recreation/sports-fields-and-courts?sport=114), the town has 2 dedicated pickleball courts, 2 courts shared with tennis and 4 courts shared with basketball and hockey.",
        ] },
        { h: "Fredericton", ul: [
          "**Fredericton Pickleball Club**: founded in 2015, more than 400 members and several venues across the city. Club membership is required to play its sessions.",
          "**Willie O’Ree Place**: 6 accessible outdoor courts, opened in 2024.",
          "**Nashwaaksis Fieldhouse** (324 Fulton Avenue): indoor municipal centre with pickleball courts and drop-in play on the schedule. See the [City page](https://www.fredericton.ca/node/3513) for times and rates.",
        ] },
        { h: "Saint John", ul: [
          "**UNB Saint John**: community pickleball from October to March, all levels. Registration with Pickleball Canada is required for insurance.",
        ] },
        { h: "Miramichi", ul: [
          "The City built the **Golden Hawk**, **Gretna Green** and **Nordin** courts, and sets aside time for pickleball in its indoor facilities.",
          "The **Miramichi Pickleball Club** posts places and times on its Facebook page.",
        ] },
        { h: "Edmundston", ul: [
          "**Pavillon sportif** (55 rue du 15 Août): indoor courts, Pavillon membership required.",
          "**Parc Richelieu**: outdoor courts.",
        ] },
        { h: "4 ways to play", ul: [
          "**Pickleball clubs and centres**: indoor courts, bookings, lessons, leagues. The easiest option in winter. See [clubs](/clubs).",
          "**Open play (drop-in)**: you show up, put your paddle in the line, and play with whoever is there. Often run by community centres and municipalities, for a few dollars.",
          "**Player groups**: players who meet every week and are looking for more people. Great for finding partners at your level. See [groups](/groups).",
          "**Outdoor courts**: more and more municipalities add pickleball lines to tennis courts or build dedicated courts. The season usually runs from May to October.",
        ] },
        { h: "How to find a game near you", ol: [
          "Start with your city’s page on PickleNB, or the [groups](/groups) and [clubs](/clubs) lists.",
          "Check your municipality’s recreation page: many open play gym schedules are posted there.",
          "Call your community centre, YMCA or local arena and ask if they offer pickleball.",
          "Go to an open play session and talk to the players: they always know the other places to play.",
        ] },
        { h: "Indoor or outdoor?", p: [
          "In a New Brunswick winter, most play happens indoors: school gyms, community centres and private clubs. In spring, the outdoor courts take over.",
          "Mind the ball: indoor balls have fewer, larger holes and are lighter. Outdoor balls have more, smaller holes and handle wind better. Ask which one is used before you go.",
        ] },
        { h: "Do you run pickleball?", p: ["If you run a club, a group or open play sessions, [post your listing for free](/create) on PickleNB. The more listings there are, the easier it is for new players to find you."] },
      ],
      faq: [
        { q: "Where can I play pickleball for free in New Brunswick?", a: "Municipal outdoor courts are often free in summer. Indoors, open play usually costs a few dollars per session. The [groups](/groups) listings show whether an activity is free." },
        { q: "Do I need to join a club to play?", a: "No. Open play and many groups are open to everyone, with no membership. Clubs often offer a drop-in rate on top of memberships." },
        { q: "How do I find players at my level?", a: "[Groups](/groups) on PickleNB show their level (beginner, 3.0, 3.5, etc.). You can filter the list by level and city." },
      ],
    },
  },
  // ---------------------------------------------------------------------------
  {
    slug: "pickleball-bathurst-belle-baie",
    published: "2026-12-09",
    updated: "2026-12-09",
    readMin: 3,
    fr: {
      title: "Où jouer au pickleball à Bathurst et Belle-Baie",
      description: "Terrains intérieurs et extérieurs, club et tournois : où jouer au pickleball à Bathurst et dans les secteurs de Belle-Baie (Beresford, Petit-Rocher, Nigadoo, Pointe-Verte).",
      intro: "La région Chaleur a son club de pickleball, des terrains extérieurs à Bathurst et un gymnase que l’on peut louer à l’heure. Voici où jouer à Bathurst et dans les secteurs de Belle-Baie, avec des informations vérifiées auprès de la Ville de Bathurst et de Pickleball Nouveau-Brunswick (décembre 2026).",
      blocks: [
        { h: "Bathurst", ul: [
          "**Club de pickleball de Bathurst** : club affilié à Pickleball Nouveau-Brunswick. Il joue au parc Centennial (extérieur) et au gymnase du Pavillon (intérieur). Contactez le club pour les horaires et les sessions.",
          "**Parc Centennial** : terrains de pickleball extérieurs, inscrits par la Ville dans ses espaces récréatifs.",
          "**Gymnase du Pavillon des Jeux du Canada** (150, rue St. George, dans l’hôtel de ville) : gymnase intérieur que le public et les groupes peuvent [louer à l’heure](https://www.bathurst.ca/en/services/recreation-and-tourism/88/pavilion-gymnasium) (25 $ de l’heure plus taxes), avec un peu d’équipement de pickleball. Pratique pour organiser une partie entre amis l’hiver.",
        ] },
        { h: "Belle-Baie (Beresford, Petit-Rocher, Nigadoo, Pointe-Verte)", p: [
          "La municipalité de Belle-Baie ne publie pas encore de liste de terrains de pickleball permanents. Le pickleball y apparaît surtout dans les activités d’été : en 2026, un atelier d’initiation au pickleball a eu lieu à l’aréna du secteur Petit-Rocher dans le cadre des Jeudis sportifs.",
          "Pour jouer toute l’année, le plus simple est de rejoindre le club de Bathurst, à quelques minutes de route. Pour connaître les activités de l’été prochain, suivez les annonces de la municipalité de Belle-Baie.",
        ] },
        { h: "Tournois et groupes dans la région", p: [
          "Consultez les [tournois à Bathurst](/tournaments/community?city=bathurst) et les [groupes à Bathurst](/groups?city=bathurst) ou [à Belle-Baie](/groups?city=belle-baie). Plus au nord-est, des clubs existent aussi à Shippagan et à Saint-Isidore.",
        ] },
        { h: "Vous organisez du pickleball dans la région ?", p: [
          "Vous jouez chaque semaine à Beresford, à Petit-Rocher ou ailleurs dans la région ? [Publiez votre groupe gratuitement](/create) sur PickleNB : c’est exactement ce que cherchent les nouveaux joueurs de la région Chaleur.",
        ] },
      ],
      faq: [
        { q: "Y a-t-il des terrains de pickleball extérieurs à Bathurst ?", a: "Oui, au parc Centennial. Le club de pickleball de Bathurst y joue pendant la saison extérieure." },
        { q: "Où jouer au pickleball l’hiver à Bathurst ?", a: "Le club de Bathurst joue au gymnase du Pavillon, à l’hôtel de ville. Le gymnase peut aussi être loué à l’heure par le public." },
        { q: "Peut-on jouer au pickleball à Belle-Baie ?", a: "Belle-Baie propose surtout des activités d’initiation l’été. Pour jouer toute l’année, le club de Bathurst est l’option la plus proche." },
      ],
    },
    en: {
      title: "Where to play pickleball in Bathurst and Belle-Baie",
      description: "Indoor and outdoor courts, club and tournaments: where to play pickleball in Bathurst and the Belle-Baie areas (Beresford, Petit-Rocher, Nigadoo, Pointe-Verte).",
      intro: "The Chaleur region has its own pickleball club, outdoor courts in Bathurst and a gym you can rent by the hour. Here is where to play in Bathurst and in the Belle-Baie areas, with information checked against the City of Bathurst and Pickleball New Brunswick (December 2026).",
      blocks: [
        { h: "Bathurst", ul: [
          "**Bathurst Pickleball Club**: affiliated with Pickleball New Brunswick. It plays at Centennial Park (outdoor) and the Pavilion gym (indoor). Contact the club for times and sessions.",
          "**Centennial Park**: outdoor pickleball courts, listed by the City among its recreation spaces.",
          "**Canada Games Pavilion Gym** (150 St. George Street, inside City Hall): indoor gym the public and groups can [rent by the hour](https://www.bathurst.ca/en/services/recreation-and-tourism/88/pavilion-gymnasium) ($25 an hour plus tax), with some pickleball equipment. Handy for a game with friends in winter.",
        ] },
        { h: "Belle-Baie (Beresford, Petit-Rocher, Nigadoo, Pointe-Verte)", p: [
          "The municipality of Belle-Baie does not yet publish a list of permanent pickleball courts. Pickleball mostly shows up in summer activities: in 2026, an intro pickleball workshop was held at the Petit-Rocher arena as part of Sports Thursdays.",
          "To play year-round, the easiest option is to join the Bathurst club, a short drive away. For next summer’s activities, follow the municipality of Belle-Baie’s announcements.",
        ] },
        { h: "Tournaments and groups in the area", p: [
          "See [tournaments in Bathurst](/tournaments/community?city=bathurst) and [groups in Bathurst](/groups?city=bathurst) or [in Belle-Baie](/groups?city=belle-baie). Further northeast, there are also clubs in Shippagan and Saint-Isidore.",
        ] },
        { h: "Do you run pickleball in the area?", p: [
          "Do you play every week in Beresford, Petit-Rocher or elsewhere in the area? [Post your group for free](/create) on PickleNB: it’s exactly what new players in the Chaleur region are looking for.",
        ] },
      ],
      faq: [
        { q: "Are there outdoor pickleball courts in Bathurst?", a: "Yes, at Centennial Park. The Bathurst Pickleball Club plays there during the outdoor season." },
        { q: "Where can I play pickleball in winter in Bathurst?", a: "The Bathurst club plays at the Pavilion gym in City Hall. The gym can also be rented by the hour by the public." },
        { q: "Can I play pickleball in Belle-Baie?", a: "Belle-Baie mostly offers intro activities in summer. To play year-round, the Bathurst club is the closest option." },
      ],
    },
  },
  // ---------------------------------------------------------------------------
  {
    slug: "pickleball-tournaments-2027-new-brunswick",
    published: "2026-12-09",
    updated: "2026-12-09",
    readMin: 3,
    fr: {
      title: "Calendrier des tournois de pickleball 2027 au Nouveau-Brunswick",
      description: "Tous les tournois de pickleball prévus en 2027 au Nouveau-Brunswick, mois par mois : dates, villes et liens d’inscription.",
      intro: "Voici tous les tournois de pickleball annoncés pour 2027 au Nouveau-Brunswick, classés par mois. Cette page se met à jour automatiquement dès qu’un nouveau tournoi est publié sur PickleNB.",
      blocks: [
        { h: "Les tournois mois par mois", widget: "calendar",
          after: ["Les dates, prix et catégories sont fournis par les organisateurs et peuvent changer. Vérifiez toujours les détails sur la page du tournoi avant de vous inscrire."] },
        { h: "Officiel ou communautaire ?", ul: [
          "**Les tournois officiels** sont sanctionnés par Pickleball Canada ou Pickleball Nouveau-Brunswick. PickleNB vérifie la preuve de sanction avant de les afficher comme officiels. Voir les [tournois officiels](/tournaments/official).",
          "**Les tournois communautaires** sont organisés par des clubs, des groupes ou des centres. Ils sont souvent plus accessibles pour un premier tournoi. Voir les [tournois communautaires](/tournaments/community).",
        ] },
        { h: "Conseils pour votre premier tournoi", ol: [
          "Choisissez une catégorie qui correspond à votre niveau réel, ou à votre cote [DUPR](/guides/dupr-rating) si le tournoi l’utilise.",
          "Inscrivez-vous tôt : les places partent vite, surtout en double.",
          "Trouvez votre partenaire avant l’inscription. Beaucoup de [groupes](/groups) sont un bon endroit pour en trouver un.",
          "Prévoyez de l’eau, une collation, une raquette de rechange et des chaussures de sport d’intérieur.",
        ] },
        { h: "Vous organisez un tournoi ?", p: ["[Publiez votre tournoi gratuitement](/create) : il apparaîtra sur cette page, sur la page de votre ville et dans la liste des tournois."] },
      ],
      faq: [
        { q: "Où trouver les tournois de pickleball au Nouveau-Brunswick ?", a: "PickleNB regroupe les tournois [officiels](/tournaments/official) et [communautaires](/tournaments/community) de la province. Cette page les présente mois par mois pour 2027." },
        { q: "Faut-il une cote DUPR pour s’inscrire ?", a: "Ça dépend du tournoi. Certains utilisent DUPR pour placer les joueurs dans les bonnes catégories, d’autres non. Le détail est indiqué sur la page de chaque tournoi. Voir notre [guide DUPR](/guides/dupr-rating)." },
        { q: "Les tournois passés restent-ils en ligne ?", a: "Oui. Les tournois terminés restent consultables dans les [tournois passés](/tournaments/past)." },
      ],
    },
    en: {
      title: "2027 pickleball tournament calendar in New Brunswick",
      description: "Every pickleball tournament planned in New Brunswick for 2027, month by month: dates, cities and registration links.",
      intro: "Here are all the pickleball tournaments announced for 2027 in New Brunswick, sorted by month. This page updates automatically as soon as a new tournament is published on PickleNB.",
      blocks: [
        { h: "Tournaments by month", widget: "calendar",
          after: ["Dates, fees and categories come from the organizers and can change. Always check the details on the tournament page before you register."] },
        { h: "Official or community?", ul: [
          "**Official tournaments** are sanctioned by Pickleball Canada or Pickleball New Brunswick. PickleNB checks the proof of sanction before showing them as official. See [official tournaments](/tournaments/official).",
          "**Community tournaments** are run by clubs, groups or centres. They are often more approachable for a first tournament. See [community tournaments](/tournaments/community).",
        ] },
        { h: "Tips for your first tournament", ol: [
          "Pick a category that matches your real level, or your [DUPR](/guides/dupr-rating) rating if the tournament uses it.",
          "Register early: spots go fast, especially in doubles.",
          "Find your partner before registering. [Groups](/groups) are a good place to find one.",
          "Bring water, a snack, a spare paddle and indoor court shoes.",
        ] },
        { h: "Running a tournament?", p: ["[Post your tournament for free](/create): it will show up on this page, on your city’s page and in the tournament list."] },
      ],
      faq: [
        { q: "Where can I find pickleball tournaments in New Brunswick?", a: "PickleNB brings together the province’s [official](/tournaments/official) and [community](/tournaments/community) tournaments. This page shows them month by month for 2027." },
        { q: "Do I need a DUPR rating to register?", a: "It depends on the tournament. Some use DUPR to place players in the right categories, others don’t. Each tournament page has the details. See our [DUPR guide](/guides/dupr-rating)." },
        { q: "Do past tournaments stay online?", a: "Yes. Finished tournaments stay available under [past tournaments](/tournaments/past)." },
      ],
    },
  },
  // ---------------------------------------------------------------------------
  {
    slug: "how-to-start-pickleball",
    published: "2026-12-09",
    updated: "2026-12-09",
    readMin: 5,
    fr: {
      title: "Comment commencer le pickleball : le guide du débutant",
      description: "Équipement, où jouer, premières parties et étiquette : tout ce qu’il faut savoir pour commencer le pickleball au Nouveau-Brunswick.",
      intro: "Le pickleball se joue sur un petit terrain, avec une raquette pleine et une balle trouée. Il s’apprend en une soirée, se joue à tout âge et se pratique surtout en double, ce qui en fait un sport très social. Voici comment bien commencer.",
      blocks: [
        { h: "L’équipement de base", ul: [
          "**Une raquette** : pour commencer, une raquette d’entrée de gamme suffit largement. Beaucoup de clubs et de sessions de jeu libre en prêtent, alors essayez avant d’acheter.",
          "**Des balles** : elles sont souvent fournies sur place. Les balles d’intérieur et d’extérieur sont différentes.",
          "**Des chaussures de sport d’intérieur ou de tennis** : elles tiennent mieux lors des déplacements latéraux que des souliers de course.",
          "**Des lunettes de protection** : recommandées, surtout près du filet.",
        ] },
        { h: "Où faire vos premières parties", p: [
          "Le plus simple est une session de **jeu libre pour débutants** ou un **cours d’initiation**. Plusieurs clubs et centres communautaires en organisent. Consultez les [groupes](/groups), les [clubs](/clubs) et notre guide [Où jouer au pickleball au Nouveau-Brunswick](/guides/where-to-play-pickleball-new-brunswick).",
        ] },
        { h: "Les règles en 30 secondes", ul: [
          "On sert **par en dessous**, en diagonale.",
          "La balle doit **rebondir une fois de chaque côté** avant qu’on puisse la frapper en volée.",
          "On ne peut pas frapper en volée dans la **zone de non-volée** (la « cuisine »), près du filet.",
          "Seule l’équipe au service marque des points. La partie se joue en général en **11 points**, avec 2 points d’écart.",
        ], after: ["Pour tout comprendre, lisez notre guide [Les règles du pickleball expliquées simplement](/guides/pickleball-rules)."] },
        { h: "L’étiquette du jeu libre", ul: [
          "Placez votre raquette dans la file d’attente (le « paddle stack ») et attendez votre tour.",
          "Annoncez le pointage avant chaque service.",
          "Sur vos lignes, en cas de doute, la balle est bonne.",
          "Jouez avec tout le monde, et dites aux autres que vous débutez : les joueurs sont en général très accueillants.",
        ] },
        { h: "Les erreurs classiques des débutants", ul: [
          "**Reculer en courant** pour une balle haute : c’est la première cause de chutes. Tournez-vous et allez vers l’arrière de côté.",
          "**Frapper trop fort** : au pickleball, le contrôle gagne plus de points que la puissance.",
          "**Rester au fond du terrain** : après le retour, avancez vers la ligne de la cuisine.",
          "**Oublier l’échauffement** : quelques minutes suffisent pour éviter les blessures.",
        ] },
        { h: "Et après ?", p: [
          "Une fois à l’aise, rejoignez un groupe régulier, prenez quelques cours, puis essayez un tournoi communautaire. Le [calendrier des tournois 2027](/guides/pickleball-tournaments-2027-new-brunswick) vous aidera à choisir.",
        ] },
      ],
      faq: [
        { q: "Le pickleball est-il difficile à apprendre ?", a: "Non. La plupart des gens jouent des parties complètes dès leur première soirée. Devenir bon demande plus de temps, mais on s’amuse tout de suite." },
        { q: "Quel âge faut-il pour jouer au pickleball ?", a: "Le pickleball se joue à tout âge. Le petit terrain et la balle légère le rendent accessible aux enfants comme aux aînés." },
        { q: "Combien coûte une raquette de pickleball ?", a: "Une raquette d’entrée de gamme suffit pour commencer. Essayez celles prêtées sur place avant d’acheter, pour trouver le poids et la prise qui vous conviennent." },
        { q: "Je viens du tennis, est-ce un avantage ?", a: "Oui pour les déplacements et le timing. Il faudra surtout apprendre à jouer plus doucement près du filet et à ne pas trop frapper." },
      ],
    },
    en: {
      title: "How to start playing pickleball: a beginner’s guide",
      description: "Gear, where to play, first games and etiquette: everything you need to know to start playing pickleball in New Brunswick.",
      intro: "Pickleball is played on a small court with a solid paddle and a plastic ball with holes. You can learn it in one evening, play it at any age, and it is mostly played in doubles, which makes it very social. Here is how to get started.",
      blocks: [
        { h: "Basic gear", ul: [
          "**A paddle**: an entry-level paddle is plenty to start. Many clubs and open play sessions lend paddles, so try before you buy.",
          "**Balls**: usually provided on site. Indoor and outdoor balls are different.",
          "**Indoor court or tennis shoes**: they grip better for side-to-side moves than running shoes.",
          "**Eye protection**: recommended, especially at the net.",
        ] },
        { h: "Where to play your first games", p: [
          "The easiest way is a **beginner open play** session or an **intro clinic**. Several clubs and community centres run them. Check the [groups](/groups), the [clubs](/clubs) and our guide [Where to play pickleball in New Brunswick](/guides/where-to-play-pickleball-new-brunswick).",
        ] },
        { h: "The rules in 30 seconds", ul: [
          "Serve **underhand**, diagonally.",
          "The ball must **bounce once on each side** before anyone can volley it.",
          "You can’t volley inside the **non-volley zone** (the “kitchen”) near the net.",
          "Only the serving team scores. Games usually go to **11 points**, win by 2.",
        ], after: ["For the full picture, read our guide [Pickleball rules explained simply](/guides/pickleball-rules)."] },
        { h: "Open play etiquette", ul: [
          "Put your paddle in the line (the “paddle stack”) and wait your turn.",
          "Call the score before every serve.",
          "On your lines, when in doubt, the ball is in.",
          "Play with everyone, and tell others you are new: players are usually very welcoming.",
        ] },
        { h: "Common beginner mistakes", ul: [
          "**Backpedalling** for a high ball: it is the main cause of falls. Turn and move back sideways.",
          "**Hitting too hard**: in pickleball, control wins more points than power.",
          "**Staying at the baseline**: after the return, move up to the kitchen line.",
          "**Skipping the warm-up**: a few minutes is enough to avoid injuries.",
        ] },
        { h: "What’s next?", p: [
          "Once you are comfortable, join a regular group, take a few lessons, then try a community tournament. The [2027 tournament calendar](/guides/pickleball-tournaments-2027-new-brunswick) will help you choose.",
        ] },
      ],
      faq: [
        { q: "Is pickleball hard to learn?", a: "No. Most people play full games on their first evening. Getting good takes longer, but it is fun right away." },
        { q: "How old do you have to be to play pickleball?", a: "Pickleball is played at any age. The small court and light ball make it accessible to kids and seniors alike." },
        { q: "How much does a pickleball paddle cost?", a: "An entry-level paddle is enough to start. Try loaner paddles first to find the weight and grip that suit you." },
        { q: "I play tennis. Is that an advantage?", a: "Yes for footwork and timing. You will mostly need to learn to play softer at the net and not overhit." },
      ],
    },
  },
  // ---------------------------------------------------------------------------
  {
    slug: "pickleball-rules",
    published: "2026-12-09",
    updated: "2026-12-09",
    readMin: 6,
    fr: {
      title: "Les règles du pickleball expliquées simplement",
      description: "Service, règle des deux rebonds, cuisine, pointage en double : les règles du pickleball expliquées clairement, avec des exemples.",
      intro: "Les règles du pickleball semblent compliquées la première fois, surtout le pointage. En réalité, il suffit de retenir quelques principes. Voici l’essentiel, expliqué simplement.",
      blocks: [
        { h: "Le terrain", ul: [
          "Le terrain mesure **20 pieds sur 44** (environ 6 m sur 13 m), la même taille qu’un terrain de badminton en double.",
          "Le filet mesure **36 pouces** sur les côtés et **34 pouces** au centre.",
          "De chaque côté du filet, une zone de **7 pieds** s’appelle la **zone de non-volée**, ou « cuisine » (*kitchen*).",
        ] },
        { h: "Le service", ul: [
          "On sert **par en dessous**, en frappant la balle sous la taille, en diagonale vers la case de service adverse.",
          "Le serveur garde au moins un pied derrière la ligne de fond.",
          "Le service doit passer par-dessus la cuisine : une balle qui tombe dans la cuisine, ou sur sa ligne, est une faute.",
          "On n’a droit qu’à **un seul essai** de service.",
        ] },
        { h: "La règle des deux rebonds", p: [
          "C’est la règle la plus importante. Après le service, **le retour doit rebondir**, puis **le coup suivant de l’équipe au service doit aussi rebondir**. Après ces deux rebonds, tout le monde peut frapper en volée (avant le rebond) ou après le rebond.",
          "Cette règle empêche l’équipe au service de monter tout de suite au filet, et rend les échanges plus longs.",
        ] },
        { h: "La cuisine (zone de non-volée)", ul: [
          "On **ne peut pas frapper en volée** quand on a un pied dans la cuisine ou sur sa ligne.",
          "Si votre élan vous emporte dans la cuisine après une volée, même après le coup, c’est une faute.",
          "On peut entrer dans la cuisine à tout moment pour jouer une balle **qui a rebondi**.",
        ] },
        { h: "Le pointage en double", p: [
          "En pointage traditionnel, **seule l’équipe au service marque des points**. Une partie se joue en général en **11 points, avec 2 points d’écart**.",
          "Le pointage s’annonce avec **trois chiffres** : les points de l’équipe au service, ceux de l’équipe adverse, puis le numéro du serveur (1 ou 2). Par exemple, « 5-3-2 » veut dire : on a 5, ils ont 3, et c’est le deuxième serveur de l’équipe.",
          "Chaque joueur de l’équipe sert à son tour. Quand l’équipe perd l’échange avec le deuxième serveur, le service passe à l’autre équipe. Exception : au tout début de la partie, l’équipe qui commence n’a qu’un serveur, d’où l’annonce « 0-0-2 ».",
          "Quand votre équipe marque, le serveur change de côté avec son partenaire et sert de l’autre case.",
        ], after: ["Certains événements utilisent le **pointage rallye**, où chaque échange donne un point. Le règlement du tournoi l’indique toujours."] },
        { h: "Les fautes les plus fréquentes", ul: [
          "La balle sort du terrain ou ne passe pas le filet.",
          "Volée dans la cuisine.",
          "Volée avant la fin des deux rebonds.",
          "La balle rebondit deux fois avant d’être frappée.",
        ], after: ["Une balle qui touche une ligne est **bonne**, sauf la ligne de la cuisine sur un service."] },
        { h: "Où trouver les règles officielles", p: [
          "Au Canada, Pickleball Canada encadre le sport, et les tournois sanctionnés suivent le règlement officiel qu’elle reconnaît. Consultez son site pour la version à jour. Pour une partie amicale, les principes ci-dessus suffisent largement.",
          "Prêt à jouer ? Lisez [comment commencer le pickleball](/guides/how-to-start-pickleball) ou trouvez un [groupe](/groups) près de chez vous.",
        ] },
      ],
      faq: [
        { q: "C’est quoi la cuisine au pickleball ?", a: "C’est la zone de 7 pieds de chaque côté du filet, appelée zone de non-volée. On ne peut pas y frapper la balle en volée, mais on peut y entrer pour jouer une balle qui a rebondi." },
        { q: "Que veut dire « 0-0-2 » ?", a: "C’est le pointage au début d’une partie en double : 0 pour l’équipe au service, 0 pour l’autre, et « 2 » parce que l’équipe qui commence n’a qu’un serveur pour son premier tour." },
        { q: "Peut-on smasher au pickleball ?", a: "Oui. On peut frapper fort en volée, à condition de ne pas être dans la cuisine et que les deux premiers rebonds aient eu lieu." },
        { q: "Une balle sur la ligne est-elle bonne ?", a: "Oui, une balle qui touche une ligne est bonne, sauf la ligne de la cuisine lors d’un service, qui est une faute." },
      ],
    },
    en: {
      title: "Pickleball rules explained simply",
      description: "Serve, two-bounce rule, the kitchen, doubles scoring: pickleball rules explained clearly, with examples.",
      intro: "Pickleball rules look complicated the first time, especially the scoring. In reality, you only need a few principles. Here are the essentials, explained simply.",
      blocks: [
        { h: "The court", ul: [
          "The court is **20 by 44 feet**, the same size as a doubles badminton court.",
          "The net is **36 inches** at the sidelines and **34 inches** in the middle.",
          "On each side of the net, a **7-foot** zone is called the **non-volley zone**, or “kitchen”.",
        ] },
        { h: "The serve", ul: [
          "Serve **underhand**, hitting the ball below the waist, diagonally into the opposite service box.",
          "The server keeps at least one foot behind the baseline.",
          "The serve must clear the kitchen: a ball landing in the kitchen, or on its line, is a fault.",
          "You only get **one attempt** at the serve.",
        ] },
        { h: "The two-bounce rule", p: [
          "This is the most important rule. After the serve, **the return must bounce**, then **the serving team’s next shot must also bounce**. After those two bounces, anyone can volley (hit before the bounce) or play off the bounce.",
          "This rule stops the serving team from rushing the net right away, and makes rallies longer.",
        ] },
        { h: "The kitchen (non-volley zone)", ul: [
          "You **can’t volley** with a foot in the kitchen or on its line.",
          "If your momentum carries you into the kitchen after a volley, even after the shot, it’s a fault.",
          "You can step into the kitchen at any time to play a ball **that has bounced**.",
        ] },
        { h: "Doubles scoring", p: [
          "In traditional scoring, **only the serving team scores**. Games are usually played to **11, win by 2**.",
          "The score is called with **three numbers**: the serving team’s score, the receiving team’s score, then the server number (1 or 2). For example, “5-3-2” means: we have 5, they have 3, and it’s our team’s second server.",
          "Each player on the team serves in turn. When the team loses the rally on the second server, the serve goes to the other team. Exception: at the very start of the game, the first serving team only gets one server, hence the call “0-0-2”.",
          "When your team scores, the server switches sides with their partner and serves from the other box.",
        ], after: ["Some events use **rally scoring**, where every rally earns a point. The tournament rules always say so."] },
        { h: "Most common faults", ul: [
          "The ball goes out or doesn’t clear the net.",
          "Volleying in the kitchen.",
          "Volleying before the two bounces are done.",
          "The ball bounces twice before being hit.",
        ], after: ["A ball that touches a line is **in**, except the kitchen line on a serve."] },
        { h: "Where to find the official rules", p: [
          "In Canada, Pickleball Canada governs the sport, and sanctioned tournaments follow the official rulebook it recognizes. Check its website for the current version. For a friendly game, the principles above are plenty.",
          "Ready to play? Read [how to start playing pickleball](/guides/how-to-start-pickleball) or find a [group](/groups) near you.",
        ] },
      ],
      faq: [
        { q: "What is the kitchen in pickleball?", a: "It’s the 7-foot zone on each side of the net, called the non-volley zone. You can’t volley the ball there, but you can step in to play a ball that has bounced." },
        { q: "What does “0-0-2” mean?", a: "It’s the score at the start of a doubles game: 0 for the serving team, 0 for the other team, and “2” because the first serving team only gets one server on its first turn." },
        { q: "Can you smash in pickleball?", a: "Yes. You can hit hard volleys, as long as you’re not in the kitchen and the first two bounces have happened." },
        { q: "Is a ball on the line in?", a: "Yes, a ball touching a line is in, except the kitchen line on a serve, which is a fault." },
      ],
    },
  },
  // ---------------------------------------------------------------------------
  {
    slug: "dupr-rating",
    published: "2026-12-09",
    updated: "2026-12-09",
    readMin: 4,
    fr: {
      title: "Comprendre sa cote DUPR au pickleball",
      description: "C’est quoi DUPR, comment la cote est calculée, comment l’obtenir et pourquoi les tournois du Nouveau-Brunswick l’utilisent.",
      intro: "De plus en plus de tournois au Nouveau-Brunswick utilisent DUPR pour former les catégories. Si vous voulez jouer en tournoi, il est utile de comprendre comment cette cote fonctionne.",
      blocks: [
        { h: "C’est quoi DUPR ?", p: [
          "DUPR (*Dynamic Universal Pickleball Rating*) est un système de cote mondial pour le pickleball. Chaque joueur a une cote qui va d’environ **2.000 à 8.000** : plus elle est haute, plus le niveau est élevé.",
          "La cote est la même partout dans le monde, ce qui permet de comparer des joueurs qui ne se sont jamais affrontés.",
        ] },
        { h: "Comment la cote est calculée", ul: [
          "La cote se base sur **les résultats de vos matchs**, pas sur une évaluation par un entraîneur.",
          "Le **pointage** compte, pas seulement la victoire : perdre 11-9 contre une équipe plus forte peut faire monter votre cote.",
          "Le niveau de vos adversaires et de votre partenaire est pris en compte.",
          "Les matchs récents comptent plus que les anciens.",
        ] },
        { h: "Comment obtenir une cote DUPR", ol: [
          "Créez un compte gratuit dans l’application ou sur le site de DUPR.",
          "Jouez des matchs enregistrés : en tournoi, en ligue, ou des matchs amicaux saisis dans l’application et confirmés par les autres joueurs.",
          "Après quelques matchs, votre cote apparaît et devient plus fiable à mesure que vous jouez.",
        ] },
        { h: "À quoi correspond chaque niveau ?", ul: [
          "**2.0 à 2.5** : débutant, apprend les règles et les coups de base.",
          "**3.0** : échanges réguliers, commence à aller au filet.",
          "**3.5** : bon contrôle, utilise le jeu court (*dinks*) et le troisième coup.",
          "**4.0 et plus** : joueur compétitif, stratégie et constance.",
        ], after: ["Ces repères sont approximatifs. Votre cote réelle dépend de vos résultats."] },
        { h: "DUPR et les tournois au Nouveau-Brunswick", p: [
          "Plusieurs tournois de la province sont des tournois **DUPR** : les matchs comptent pour votre cote, et les catégories sont parfois basées sur elle. La page de chaque tournoi sur PickleNB indique les catégories et les niveaux.",
          "Consultez le [calendrier des tournois 2027](/guides/pickleball-tournaments-2027-new-brunswick) pour trouver votre prochain tournoi.",
        ] },
      ],
      faq: [
        { q: "DUPR est-il gratuit ?", a: "La création d’un compte et l’obtention d’une cote sont gratuites. DUPR propose aussi des options payantes, qui ne sont pas nécessaires pour avoir une cote." },
        { q: "Faut-il une cote DUPR pour jouer en tournoi ?", a: "Pas toujours. Certains tournois l’exigent pour placer les joueurs, d’autres acceptent une auto-évaluation. Vérifiez sur la page du tournoi." },
        { q: "Pourquoi ma cote a-t-elle baissé alors que j’ai gagné ?", a: "Parce que DUPR tient compte du pointage et du niveau des adversaires. Gagner de peu contre une équipe beaucoup plus faible peut faire baisser légèrement votre cote." },
      ],
    },
    en: {
      title: "Understanding your DUPR rating in pickleball",
      description: "What DUPR is, how the rating is calculated, how to get one and why New Brunswick tournaments use it.",
      intro: "More and more tournaments in New Brunswick use DUPR to set categories. If you want to play tournaments, it helps to understand how the rating works.",
      blocks: [
        { h: "What is DUPR?", p: [
          "DUPR (Dynamic Universal Pickleball Rating) is a worldwide rating system for pickleball. Every player has a rating from about **2.000 to 8.000**: the higher it is, the stronger the player.",
          "The rating is the same everywhere in the world, so you can compare players who have never played each other.",
        ] },
        { h: "How the rating is calculated", ul: [
          "The rating is based on **your match results**, not on a coach’s assessment.",
          "The **score** matters, not just the win: losing 11-9 to a stronger team can raise your rating.",
          "Your opponents’ and partner’s levels are taken into account.",
          "Recent matches count more than older ones.",
        ] },
        { h: "How to get a DUPR rating", ol: [
          "Create a free account in the DUPR app or website.",
          "Play recorded matches: in tournaments, leagues, or friendly matches entered in the app and confirmed by the other players.",
          "After a few matches, your rating appears and becomes more reliable the more you play.",
        ] },
        { h: "What does each level mean?", ul: [
          "**2.0 to 2.5**: beginner, learning the rules and basic shots.",
          "**3.0**: steady rallies, starting to come to the net.",
          "**3.5**: good control, uses dinks and the third shot.",
          "**4.0 and up**: competitive player, strategy and consistency.",
        ], after: ["These are rough guides. Your actual rating depends on your results."] },
        { h: "DUPR and New Brunswick tournaments", p: [
          "Several tournaments in the province are **DUPR** tournaments: matches count toward your rating, and categories are sometimes based on it. Each tournament page on PickleNB lists the categories and levels.",
          "Check the [2027 tournament calendar](/guides/pickleball-tournaments-2027-new-brunswick) to find your next tournament.",
        ] },
      ],
      faq: [
        { q: "Is DUPR free?", a: "Creating an account and getting a rating are free. DUPR also offers paid options, which you don’t need to have a rating." },
        { q: "Do I need a DUPR rating to play a tournament?", a: "Not always. Some tournaments require it to place players, others accept a self-rating. Check the tournament page." },
        { q: "Why did my rating drop even though I won?", a: "Because DUPR considers the score and the opponents’ level. A narrow win against a much weaker team can lower your rating slightly." },
      ],
    },
  },
];
