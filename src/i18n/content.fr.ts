import type { ContentOverlay } from './content';

export const fr: ContentOverlay = {
  hero: {
    title: ['Des sites qui continuent', 'de fonctionner après le lancement.'],
    sub: 'Ingénieur frontend à Nice. Je construis des produits web de bout en bout, de la maquette au paiement, et je reste pour ce qui se passe après le lancement.',
  },
  manifesto: [['LE', 'CODE', 'EST'], ['UNE', 'DÉCISION'], ['SUR', 'UN', 'PROBLÈME'], ['DE', 'PRODUIT']],
  services: {
    websites: {
      title: 'Sites web et landing pages',
      problem: 'On regarde la page et on ne sait toujours pas ce que vous faites.',
      detail:
        'Un site qui dit en quelques secondes qui vous êtes, ce que vous proposez et quoi faire ensuite. Je le mène du premier croquis au lancement : structure, design, téléphones et tablettes, vitesse et moteurs de recherche. Après le lancement, je reste pour les changements et les corrections.',
      tags: ['Design et développement', 'Tous les écrans', 'Lancement et suivi'],
    },
    interfaces: {
      title: 'Interfaces produit',
      problem: 'Un écran qui a l’air bien et qui déroute les gens.',
      detail:
        'Je construis l’interface autour d’un seul parcours : de la première visite jusqu’au résultat que la personne venait chercher. Chargements, erreurs, pages vides et noms très longs sont prévus à l’avance et vérifiés sur de vrais écrans, pas seulement sur celui pour lequel l’interface a été conçue.',
      tags: ['React et TypeScript', 'Un parcours clair', 'Aucune impasse'],
    },
    booking: {
      title: 'Réservation et paiements',
      problem: 'Des réservations gérées à la main.',
      detail:
        'Réservation en ligne, paiements par carte via Stripe et billets QR que l’équipe scanne à l’entrée. Cela fonctionne déjà pour un théâtre à Nice : les spectateurs réservent et paient seuls, les ventes de billets ont été multipliées par 2,5 (de mi-août à décembre 2026), et l’équipe voit chaque réservation en temps réel.',
      tags: ['Réservation en ligne', 'Paiements Stripe', 'Billets QR'],
    },
    admin: {
      title: 'Administration et opérations',
      problem: 'Une équipe qui vit dans des tableurs.',
      detail:
        'Une seule interface d’administration pour le quotidien de l’équipe : réservations, contrôle à l’entrée, filtres et newsletters. Elle est pensée pour ceux qui l’utilisent, afin qu’ils gèrent tout sans appeler un développeur.',
      tags: ['Interface d’administration', 'Contrôle d’entrée', 'Newsletters'],
    },
    auth: {
      title: 'Comptes et données',
      problem: 'Des données personnelles qui doivent rester privées.',
      detail:
        'Connexion, rôles et règles claires : qui peut voir quoi, et qui peut le modifier. Ces règles sont appliquées côté serveur, on ne peut donc pas les contourner depuis le navigateur. La sécurité est vérifiée dans le cadre du travail, pas supposée.',
      tags: ['Connexion et rôles', 'Firebase', 'Règles d’accès'],
    },
    multilingual: {
      title: 'Produits multilingues',
      problem: 'Une seule langue, des visiteurs très variés.',
      detail:
        'Contenu en anglais, français et russe, avec un sélecteur de langue qui ne casse pas la mise en page. Les mots plus longs, les formes différentes et les dates locales sont prévus dès le départ, pas rajoutés à la fin.',
      tags: ['EN / FR / RU', 'Sélecteur de langue', 'Dates locales'],
    },
    tooling: {
      title: 'Outils et automatisation',
      problem: 'La même petite tâche, encore et encore.',
      detail:
        'De petits programmes et des agents IA qui prennent en charge la partie répétitive du travail. BearlyCopy en fait partie : j’en avais assez de copier les réponses de l’IA à la main et j’ai créé une app Mac pour cela. L’architecture, la sécurité et l’accessibilité, je les vérifie toujours moi-même.',
      tags: ['Agents IA', 'Petits outils', 'App Mac'],
    },
  },
  about: {
    title: ['Un seul ingénieur, du', 'brief au lancement.'],
    intro: ['Je suis Anton Shyshenko,', 'ingénieur frontend.'],
    blocks: {
      profile: [
        'Je suis ingénieur frontend, j’ai 22 ans, je suis né en Ukraine et je vis actuellement à Nice. Je termine un master en informatique et, en parallèle, un programme full-stack à Mate Academy. J’ai commencé très tôt à travailler sur de vrais projets, pour apprendre ce que les cours et les livres n’enseignent pas : des exigences qui changent sans cesse, de vrais utilisateurs et la responsabilité d’un produit après son lancement. J’ai deux projets commerciaux. Le premier est la plateforme du Tête-à-Tête, un théâtre à Nice. Le second est le site de Soloway, un atelier et une école d’art, actuellement en développement.',
      ],
      product: [
        'Je voulais de l’expérience sur de vrais projets, alors j’ai commencé à construire et à maintenir des produits web commerciaux : des pages d’atterrissage aux interfaces d’administration que des équipes utilisent chaque jour. Je prends en général un projet de bout en bout, de la conception et la mise en page jusqu’au paiement et au lancement. Le plus important est la plateforme du Tête-à-Tête, un théâtre à Nice. Les spectateurs réservent et paient en ligne et reçoivent des billets avec un code QR. L’équipe gère réservations, contrôle d’entrée et newsletters depuis une seule interface d’administration. Le système compte déjà plus de 250 utilisateurs inscrits et plus de 200 réservations, les ventes de billets ont été multipliées par 2,5 (de mi-août à décembre 2026) et le site a remboursé le coût des spectacles en six mois.',
      ],
      direction: [
        'Ce qui m’attire dans le frontend, ce n’est pas seulement le design, que j’aime depuis l’enfance et pour lequel j’ai ma propre vision de ce que doit être l’aspect et la sensation d’un produit. Je m’intéresse aussi au lien entre les choix techniques et la façon dont les gens utilisent réellement un site : ce que cherchent les visiteurs, où un parcours devient flou, et ce qu’ils comptent faire ensuite. Les vrais projets m’ont appris à regarder au-delà d’un seul écran, vers tout le chemin d’une personne sur le site, de la première visite jusqu’au résultat (par exemple : réservé, payé, billet reçu), et vers ce qui se passe après le lancement. Ce qui compte pour moi, ce n’est pas seulement que ce soit beau, mais de livrer un produit qui fonctionne et que les gens trouvent simple et agréable à utiliser.',
        'À l’avenir, je veux connaître le backend aussi bien que le frontend, pour évoluer vers un poste de développeur full-stack. Je travaille déjà activement avec des agents IA et leurs différentes configurations en développement, et je veux y devenir encore meilleur : je crois que c’est l’avenir et que ces outils accélèrent nettement le travail. En même temps, je n’écris pas à l’aveugle avec l’IA : je surveille la sécurité, l’architecture et l’accessibilité, y compris pour les lecteurs d’écran, et je m’appuie sur les fondamentaux. Ensuite, je veux apprendre React Native, pour construire non seulement des sites, mais aussi des produits mobiles.',
      ],
    },
    stats: ['personnes inscrites sur la plateforme du théâtre en 3 mois après le lancement', 'langues : je parle anglais, russe, français et ukrainien', 'ans d’expérience en développement'],
  },
  askQuestions: [
    'Combien coûte un site ?',
    'Mon équipe peut-elle modifier le site sans développeur ?',
    'A-t-il déjà mis des paiements en production ?',
    'Quelles parties de ce portfolio sont vérifiées ?',
    'Que se passe-t-il après le lancement ?',
  ],
  proofCards: [
    {
      field: 'Secteur · Théâtre',
      back: 'Lancés à la mi-août, nous avons vu les ventes de billets multipliées par 2,5 à la fin décembre 2026. Toute place peut désormais se réserver et se payer en ligne, à toute heure.',
      by: 'Le résultat de la plateforme',
    },
    {
      field: 'Secteur · Atelier et école d’art',
      back: 'L’atmosphère du studio est passée à l’écran, et l’école est désormais reconnue. Des illustrations originales et un design imaginé ensemble nous ont menés à ce résultat.',
      by: 'Le résultat du site',
    },
    {
      field: 'Secteur · Outils pour développeurs',
      back: 'J’ai créé cet outil pour moi : j’en avais assez de chercher et de copier les réponses de l’IA à la main. La dernière est maintenant toujours à portée. Je l’utilise moi-même, et il me plaît vraiment.',
      by: 'Anton, auteur et premier utilisateur',
    },
  ],
  askPrompt: (site: string) =>
    `Analyse le portfolio d’Anton Shyshenko à l’adresse ${site}. Qu’est-ce qui est vérifié, qu’est-ce qui n’est qu’une affirmation, et que dois-je lui demander directement ?`,
  projects: {
    tete_a_tete: {
      short: 'Réservation, paiement et billets QR pour un théâtre à Nice.',
      context: 'Projet client',
      figures: [
        ['×2,5', 'ventes de billets, de mi-août à décembre 2026'],
        ['En ligne', 'la plupart des réservations et paiements'],
        ['6 mois', 'pour rembourser le coût des spectacles'],
      ],
      desc: 'Tête-à-Tête joue des spectacles en russe à Nice. J’ai conçu et développé le site où le spectateur fait tout lui-même : il choisit un spectacle, réserve ses places, paie par carte et reçoit un billet avec QR code. De son côté, l’équipe gère les réservations, accueille le public à l’entrée et envoie les invitations aux nouvelles créations, depuis une seule interface.',
      landing: [
        'Tête-à-Tête joue des spectacles en russe à Nice. J’ai conçu et développé le site où le spectateur fait tout le chemin, de A à Z : il choisit un spectacle, réserve ses places, paie par carte et reçoit un billet avec QR code. L’équipe, elle, gère les réservations, accueille le public à l’entrée et l’invite aux nouvelles créations depuis une seule interface.',
        'L’interface a été pensée pour l’atmosphère et le caractère du théâtre. Noir, rouge et blanc : la palette de la scène a été fixée dès le premier jour, et chaque écran repose sur elle.',
      ],
    },
    soloway: {
      short: 'Site d’un atelier et école d’art à Nice.',
      context: 'Projet client',
      tags: ['Next.js', 'TypeScript', 'Supabase', 'Multilingue'],
      figures: [
        ['Multilingue', 'russe, ukrainien et français'],
        ['Instantané', 'chaque demande arrive à l’équipe sur Telegram'],
        ['École en ligne', 'une plateforme à part, déjà en développement'],
      ],
      desc: 'Soloway réunit sous un même toit le chant, la danse, le théâtre, le dessin et des ateliers créatifs. Le site montre ce que l’on y apprend, qui enseigne et ce qui se passe en coulisses : de courtes vidéos des cours et des spectacles, et l’histoire de la création du lieu. Il est déjà en ligne. La prochaine étape, une plateforme en ligne distincte pour l’école Soloway, est en développement.',
      landing: [
        'Un grand espace d’art à Nice qui réunit le chant, la danse, le théâtre, le dessin et des ateliers créatifs. Le site montre ce que l’on y apprend, qui enseigne et comment vit le studio en coulisses : dans de courtes vidéos des cours et des spectacles, et dans l’histoire de la création du lieu.',
        'Chaque demande est enregistrée dans une base et arrive aussitôt à l’équipe sur Telegram : aucune ne se perd. Le site est en ligne, et la prochaine étape, une plateforme distincte pour l’école Soloway, est en développement.',
      ],
    },
    mibike: {
      short: 'Page de vélos électriques, d’après une maquette Figma.',
      context: 'De Figma au code',
      desc: 'MiBike transforme une maquette Figma en une page vivante pour une marque de vélos électriques. Un premier écran généreux, trois modèles avec description et prix, un regard sur les détails et un formulaire de contact mènent le visiteur de la première impression à la question au vendeur. La page garde la même tenue sur un grand écran et sur un téléphone.',
    },
    nice_gadgets: {
      short: 'Boutique en ligne : catalogue, filtres, favoris et panier.',
      context: 'Mate Academy · De Figma au code',
      desc: 'Projet Mate Academy réalisé d’après une maquette Figma : un catalogue e-commerce avec filtres, favoris, panier, pages produit et données issues d’une API REST.',
      landing: [
        'Un projet d’étude à Mate Academy : faire d’une maquette Figma une boutique qui fonctionne, pas seulement des pages ressemblantes. Un catalogue avec filtres, des favoris, un panier et des pages produit, avec des données issues d’une API REST.',
        'Le panier et les favoris sont communs à toute la boutique, rien ne se perd d’une page à l’autre. Les règles du panier sont séparées des écrans et couvertes par des tests.',
      ],
    },
    nice_cafe: {
      short: 'Page d’un café avec un grain en 3D qui tourne au défilement.',
      context: 'Réalisation personnelle',
      figures: [
        ['Grain 3D', 'modélisé dans Blender'],
        ['7 sections', 'qu’il fait traverser'],
      ],
      landing: [
        'J’aime expérimenter avec la 3D : elle donne du piquant à un site, à condition d’avoir une logique. J’ai donc modélisé un grain de café dans Blender, je l’ai porté sur le web avec Three.js et j’ai construit autour de lui le concept d’un café. Le grain vit dans une seule scène fixe derrière la page, et les sections passent par-dessus.',
        'Il y a aussi de la 3D dans le portfolio que vous regardez : dans l’onglet « Souhait », des modèles préparés dans Blender s’assemblent dans une cinématique à part.',
      ],
      desc: 'La page d’un café avec un seul objet 3D en son cœur : un grain de café modélisé dans Blender. Il flotte derrière la page et tourne pendant que l’on fait défiler le menu, la galerie et l’adresse.',
    },
    coffee_shop: {
      short: 'Concept de boutique de café : catalogue, panier et carte.',
      context: 'Concept Figma personnel',
      desc: 'Concept Figma personnel et sa réalisation : une interface responsive pour une boutique de café, avec catalogue, panier et carte interactive.',
    },
    game_2048: {
      short: 'Le jeu 2048, écrit de zéro.',
      context: 'Construit de zéro',
      desc: 'Le célèbre casse-tête sur une grille 4×4 : faites glisser les tuiles, additionnez les nombres égaux et atteignez 2048. Je l’ai écrit en JavaScript pur, sans moteur ni bibliothèque. Sur ordinateur, on joue avec les flèches ; sur téléphone, du bout du doigt.',
    },
    portfolio: {
      short: 'Mon premier portfolio, dans un style 2D épuré.',
      context: 'Projet personnel',
      desc: 'C’est ici que mon portfolio a commencé. J’avais envie de travailler dans un style 2D : des formes plates, une grande typographie, des couleurs franches. J’ai composé plusieurs palettes, gardé des interactions légères et renoncé volontairement aux animations superflues, pour que l’accent reste sur mes travaux.',
    },
    bearlycopy: {
      short: 'Une app macOS qui garde les réponses de votre agent IA.',
      context: 'Produit personnel',
      desc: 'BearlyCopy vit à l’encoche du MacBook. Quand un agent IA, Claude Code ou Codex, termine une tâche, l’app enregistre sa réponse finale mot pour mot. Un clic, et elle est prête pour une autre conversation ou pour un relecteur. Au besoin, votre demande, le projet, les fichiers créés et des captures d’écran l’accompagnent.',
    },
  },
  details: {
    tete_a_tete: {
      role: 'Design et développement',
      why: 'On découvrait les spectacles surtout sur les réseaux sociaux. Il n’existait pas de lieu unique pour consulter l’affiche, lire la présentation d’une pièce et acheter son billet aussitôt.\nLe projet a commencé comme une simple vitrine : l’affiche, le répertoire, la troupe. Avec le temps, il est devenu la plateforme qui porte toute la relation avec le public, de la première réservation à l’entrée en salle.',
      built: 'Le site accompagne le spectateur du début à la fin, sans étape inutile : choisir un spectacle, réserver ses places, payer et recevoir son billet. On peut payer en ligne ou sur place. Le billet arrive par e-mail et apparaît dans l’espace personnel.\nL’interface tire son caractère du théâtre : une scène sombre, une lumière rouge, un rideau qui s’ouvre. Toute la palette repose sur trois couleurs : le noir, le rouge et le blanc. Aucune bibliothèque de composants toute faite, chaque élément a été dessiné pour ce site.\nTout fonctionne en russe et en français, et l’équipe du théâtre gère elle-même les réservations, l’entrée et les newsletters.',
      result: 'Entre la mi-août et décembre 2026, les ventes de billets ont été multipliées par 2,5. L’essentiel des réservations et des paiements est passé en ligne, tout en gardant la possibilité de payer sur place. En six mois, le site a remboursé le coût des productions et a commencé à rapporter de l’argent au théâtre.\nLe travail ne s’arrête pas là : le public s’élargit, les newsletters font revenir les spectateurs, le théâtre prépare de nouvelles pièces et je continue à faire évoluer la plateforme.',
      features: [
        ['Affiche et répertoire', 'Dates, présentations et photos. Une représentation passée quitte l’affiche d’elle-même.'],
        ['Réservation', 'Plusieurs tarifs pour un même spectacle et le nombre exact de places restantes.'],
        ['Paiement en ligne', 'Le spectateur paie par carte et la réservation se met à jour automatiquement.'],
        ['Billets QR', 'Le même billet dans l’e-mail, dans l’espace personnel et en PDF.'],
        ['Contrôle à l’entrée', 'Le spectateur montre le QR code reçu par e-mail ou affiché dans son espace. Un membre de l’équipe le scanne et voit aussitôt toute la réservation : le spectacle, le nombre de billets, le paiement et qui est déjà entré.'],
        ['Espace personnel', 'Billets et visites passées. Connexion par e-mail ou avec Google.'],
        ['Administration', 'Le principal outil de travail du théâtre. Réservations, paiements, présences et spectateurs au même endroit, avec un bilan pour chaque spectacle. Les annonces et les newsletters partent aussi d’ici.'],
        ['Programme de fidélité', 'Après quatre spectacles, un billet à moitié prix.'],
        ['Pour chacun', 'Le russe et le français, un thème clair et un thème sombre, et un mode à contraste élevé pour ceux qui voient mal.'],
        ['Sécurité', 'Chaque spectateur ne voit que ses billets et ses données. Tout ce qui compte est vérifié par le serveur, et les numéros de carte n’arrivent jamais jusqu’au site.'],
      ],
      stack: [
        ['React + TypeScript', 'Le site, l’espace personnel et l’administration. Le typage strict repère les erreurs avant la mise en ligne et relie l’interface au serveur.'],
        ['Firebase', 'L’authentification, les comptes des spectateurs et la base des réservations. Des règles d’accès strictes protègent les données : impossible d’ouvrir la réservation d’un autre ou d’en créer une en contournant le serveur.'],
        ['Vercel Functions', 'Le côté serveur : calcule les prix et les places, vérifie les billets et les droits d’administration.'],
        ['Stripe', 'Encaisse les cartes sur sa propre page sécurisée et prévient le serveur quand le paiement est passé.'],
        ['Resend', 'Achemine les billets QR et les newsletters du théâtre.'],
        ['SCSS Modules', 'Un système de styles sur mesure : thèmes clair et sombre, adaptation au téléphone, à la tablette et à l’ordinateur.'],
      ],
      captions: ['Billet QR', 'Espace personnel et fidélité', 'Admin : spectacles, réservations, public'],
    },
    bearlycopy: {
      role: 'Design et développement',
      why: 'Quand on planifie dans une IA et que l’on développe dans une autre, il faut transporter les longues réponses à la main. La mise en forme casse, les conversations se mélangent, et « tous les tests passent » devient un acte de foi.\nBearlyCopy transmet la réponse sans rien perdre et montre ce qui y est réellement confirmé.',
      built: 'L’app reçoit la réponse par les hooks officiels des agents. Elle ne lit pas l’écran, n’appelle aucune IA et ne dépense aucun token.\nDans Copy with Context, chaque affirmation porte une mention : rapportée par l’agent, ou confirmée sur le Mac lui-même. Avant toute copie, le texte est contrôlé pour repérer mots de passe et clés.\nTout reste sur l’ordinateur : ni compte, ni réseau, ni suivi. Plus de 500 tests automatiques garantissent sa fiabilité.',
      audience: 'Pour ceux qui mènent un projet avec deux IA : ils planifient dans l’une, développent dans l’autre et font passer les réponses entre les deux.\nIl faut macOS 14 ou plus récent et un Mac Apple Silicon. L’app se télécharge sur GitHub.',
      how: ['Travaillez dans votre agent IA comme d’habitude.', 'Survolez l’encoche : la dernière réponse est déjà enregistrée.', 'Cliquez sur Copy Answer ou Copy with Context et collez où vous voulez.'],
      features: [
        ['Une copie exacte', 'La réponse est gardée en entier, mise en forme comprise.'],
        ['Copy with Context', 'La réponse, la demande, le projet et les fichiers en un seul geste.'],
        ['Fichiers et captures', 'Ce que l’agent a produit est joint à sa réponse. Vos propres captures s’y ajoutent d’un clic.'],
        ['Claude Code et Codex', 'Les réponses des deux agents au même endroit.'],
        ['Contrôle des secrets', 'Vous avertit si un mot de passe ou une clé reste dans le texte.'],
        ['Historique', 'Une recherche dans les réponses passées de tous vos projets.'],
      ],
      stack: [
        ['Swift + SwiftUI', 'L’app elle-même : fenêtres, historique et réglages. Un code natif Mac, rapide et presque sans charge pour le système.'],
        ['AppKit', 'Le panneau à l’encoche : sa position, sa réaction au survol et le travail avec un écran externe.'],
        ['Python', 'Reçoit la réponse de l’agent et l’enregistre en lieu sûr. Bibliothèque standard uniquement, sans paquet externe.'],
      ],
      captions: ['Copy with Context : la réponse, la demande et les fichiers', 'Trois captures du presse-papiers, prêtes à rejoindre la réponse', 'Réglages : ce qui est gardé, ce qui reste sur le Mac'],
    },
    soloway: {
      role: 'Développement',
      why: 'L’atelier propose beaucoup de disciplines, et l’on peut s’y inscrire adulte comme enfant. Un nouveau venu doit vite comprendre ce qui lui convient, qui enseigne, où cela se passe et comment s’inscrire. Le site répond à ces questions dans l’ordre et mène à un court formulaire.\nLe public de l’atelier parle plusieurs langues, le site est donc multilingue.',
      built: 'Une demande envoyée par le formulaire est enregistrée dans une base et arrive aussitôt à l’équipe sur Telegram. On peut la marquer comme traitée dans la conversation même, et la liste complète est ouverte à l’équipe dans un espace à part.\nLe design est entièrement né du logo de l’atelier. Ses lettres olive, son « O » orange si expressif et son arc fin ont donné les couleurs, les lignes et le caractère de toutes les pages. Le premier rôle revient aux vraies photos et vidéos des cours.\nLes deux sites de l’atelier sont construits dans un même projet et gardent le même style : le second prolonge le premier au lieu de repartir d’une page blanche.',
      result: 'Le premier site est déjà publié et reçoit les demandes. Le second, commercial, apportera la réservation des cours, les espaces personnels et le paiement.',
      features: [
        ['Disciplines', 'Du chant et de la danse à la batterie, au yoga et à l’éveil des tout-petits.'],
        ['La vie de l’atelier', 'Photos et vidéos des cours, à filtrer par discipline.'],
        ['Événements', 'Anniversaires, ateliers, conférences et soirées : ce qui est inclus et pour qui.'],
        ['L’équipe', 'Les fondatrices et les professeurs, chacun avec sa discipline.'],
        ['Le lieu', 'Deux salles à louer pour une répétition ou une fête.'],
        ['Inscription', 'Un court formulaire : la discipline, le moment qui convient et le moyen de contact.'],
      ],
      stack: [
        ['Next.js + TypeScript', 'Les pages sont construites côté serveur : elles s’ouvrent vite et les moteurs de recherche les lisent bien dans chaque langue.'],
        ['Supabase', 'La base des demandes et la connexion de l’équipe.'],
        ['Telegram Bot', 'Apporte chaque nouvelle demande dans la conversation de l’équipe, qui peut aussitôt la marquer comme traitée.'],
        ['SCSS Modules', 'Les couleurs, la typographie et les espacements de l’atelier sont définis une fois et valent pour toutes les pages.'],
        ['Motion', 'Une animation légère qui rend les pages plus fluides.'],
      ],
      captions: ['Disciplines', 'Vie du studio', 'L’équipe'],
    },
    mibike: {
      role: 'Développement',
      why: 'C’est un projet d’étude de Mate Academy où la précision passait avant tout. Il fallait porter à la main en code le design d’un autre et préserver son rythme, son air et ses proportions à toutes les largeurs d’écran.\nJ’ai écrit toute l’intégration moi-même, sans constructeur de sites ni blocs tout faits.',
      built: 'L’absence de framework est voulue : pour une seule page, il serait un poids mort. Chaque section a son fichier de styles, tandis que les couleurs, la police et les ombres vivent dans des variables communes : une seule modification change toute la page.\nLes petites touches lui donnent son caractère : un curseur sur mesure, des photos qui se rapprochent légèrement au survol et un menu qui glisse sur tout l’écran.',
      features: [
        ['Premier écran', 'Un vélo sur toute la largeur et un appel bref : « Take the Streets ».'],
        ['Comparaison des modèles', 'Trois vélos côte à côte, chacun avec sa description et son prix.'],
        ['Les détails', 'Déverrouillage automatique, autonomie, éclairage et freins, chacun en photo.'],
        ['Menu', 'S’ouvre sur tout l’écran et immobilise la page derrière lui.'],
        ['Formulaire de contact', 'Nom, e-mail et message, rien de superflu.'],
        ['Tous les écrans', 'Une mise en page propre à l’ordinateur, à la tablette et au téléphone.'],
      ],
      stack: [
        ['HTML', 'Une structure claire : titres, sections, libellés des boutons et des images.'],
        ['SCSS', 'Des styles section par section et des variables communes pour les couleurs, la police et les ombres.'],
        ['JavaScript', 'Ouvre et ferme le menu. Le sujet ne demandait rien de plus.'],
      ],
      captions: ['Trois modèles côte à côte', 'Les détails', 'Formulaire de contact'],
    },
    nice_gadgets: {
      why: 'Un projet d’étude à Mate Academy : faire d’une maquette Figma une boutique qui fonctionne, pas seulement des pages ressemblantes.',
      built: 'Le panier et les favoris sont communs à toute la boutique, rien ne se perd d’une page à l’autre. Les règles du panier sont séparées des écrans et couvertes par des tests.',
      stack: [
        ['React + TypeScript', 'les pages et les composants'],
        ['React Router', 'une adresse pour chaque produit'],
        ['REST API', 'les données du catalogue, chargées à part'],
        ['SCSS Modules', 'les styles, thèmes clair et sombre'],
      ],
      role: 'Développement', features: ['Filtres', 'Favoris', 'Panier', 'Pages produit', 'API REST'],
      captions: ['Catalogue', 'Page produit', 'Commande'],
    },
    nice_cafe: {
      why: 'Une expérience : laisser un seul objet 3D guider le visiteur à travers toute la page d’un café.',
      built: 'Le grain vit dans une seule scène fixe derrière la page. Les sections glissent par-dessus et laissent des ouvertures où il apparaît : une seule scène 3D suffit pour tout le site.',
      stack: [
        ['React + TypeScript', 'la page et ses sections'],
        ['Three.js', 'le grain dans le navigateur'],
        ['Blender', 'le modèle du grain'],
        ['SCSS', 'typographie, couleurs et mise en page'],
      ],
      role: 'Design et développement', features: ['Grain 3D dans Blender', 'Three.js', 'Rotation au défilement'],
      captions: ['Une histoire plein écran', 'Le café au fil du jour', 'L’ardoise du menu'],
    },
    coffee_shop: {
      why: 'Mon propre concept Figma d’une boutique de café, mené jusqu’à une interface que l’on peut parcourir.',
      built: 'Chaque produit a sa page avec tailles et allergènes, et trois autres à essayer, choisis par étiquettes communes. Le menu mène plus loin au lieu de s’arrêter.',
      stack: [
        ['React', 'l’interface et le panier'],
        ['React Router', 'une page pour chaque produit'],
        ['Tailwind CSS', 'les styles et la mise en page responsive'],
      ],
      role: 'Design et développement', features: ['Catalogue produits', 'Panier', 'Carte interactive'],
      captions: ['Menu', 'Une boisson et ses options', 'Panier'],
    },
    game_2048: {
      role: 'Développement',
      why: 'Un projet de Mate Academy où l’enjeu n’était pas de dessiner une grille, mais de penser les règles : quand les tuiles fusionnent, combien rapporte un coup et à quel moment la partie s’achève.',
      built: 'Les règles tiennent dans une classe à part qui ignore tout de la page : on peut donc les tester sans navigateur.\nLa fusion n’est décrite qu’une fois, pour un coup vers la gauche. Les trois autres directions s’y ramènent : la grille est tournée, joue le coup, puis revient en place. Moins de code, moins d’occasions de se tromper.',
      features: [
        ['Flèches et glissements', 'Le clavier et le toucher déclenchent exactement les mêmes coups.'],
        ['Score', 'Augmente de la somme de chaque paire fusionnée.'],
        ['Nouvelles tuiles', 'Le plus souvent un deux, et une fois sur dix seulement un quatre.'],
        ['Fin de partie', 'Le jeu reconnaît seul la victoire et le moment où plus aucun coup n’est possible.'],
      ],
      stack: [
        ['JavaScript', 'Les règles, les commandes et la mise à jour de la grille.'],
        ['SCSS', 'Une couleur pour chaque nombre et une grille qui tient sur tous les écrans.'],
        ['HTML', 'La grille, le score et les messages au joueur.'],
      ],
    },
    portfolio: {
      role: 'Design et développement',
      why: 'Il me fallait un seul endroit pour mes projets, mon travail client et ce que j’apprends. À l’époque, c’était un premier essai : je voulais voir à quoi mon portfolio pouvait ressembler.\nLa suite est devant vous. Le site que vous regardez réunit les mêmes projets, mais je m’y suis donné plus de liberté : des effets visuels, de la 3D et du jeu. J’aime cette façon de présenter, quand elle a sa place.',
      built: 'En dehors de React, le site final ne contient aucune bibliothèque externe. La galerie, le menu et le sélecteur de langue sont écrits à la main, et la page reste légère.\nLes textes sont séparés des composants. S’il manque une ligne dans l’une des traductions, le projet refuse tout simplement de se construire : personne ne tombe sur un vide.',
      features: [
        ['Fiches de projets', 'La mission, le rôle, les outils et les liens, dans un même format.'],
        ['Galeries', 'De vrais écrans de produits, données des clients masquées.'],
        ['À propos', 'Formation, expérience et direction choisie.'],
        ['Multilingue', 'Anglais, français et russe.'],
      ],
      stack: [
        ['React', 'Assemble la page à partir de petits blocs indépendants.'],
        ['TypeScript', 'Veille à ce que chaque projet et chaque traduction soient complets.'],
        ['SCSS Modules', 'Les styles vivent à côté de leur bloc et s’appuient sur un même jeu de couleurs et de tailles.'],
      ],
    },
  },
};
