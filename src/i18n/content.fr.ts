import type { ContentOverlay } from './content';

export const fr: ContentOverlay = {
  hero: {
    title: ['Des sites qui continuent', 'de fonctionner après le lancement.'],
    sub: 'Ingénieur frontend à Nice. Je construis des produits web de bout en bout, de la maquette au paiement, et je reste pour ce qui se passe après le lancement.',
  },
  manifesto: [['LE', 'CODE', 'EST'], ['UNE', 'DÉCISION'], ['SUR', 'UN', 'PROBLÈME'], ['DE', 'PRODUIT']],
  services: {
    interfaces: {
      title: 'Interfaces produit',
      problem: 'Un écran qui a l’air bien et qui déroute les gens.',
      detail:
        'Je construis l’interface autour d’un seul parcours : de la première visite jusqu’au résultat que la personne venait chercher. L’état, les données de l’API et chaque cas limite sont traités en React et TypeScript, et vérifiés sur de vrais écrans, pas seulement sur celui pour lequel l’interface a été conçue.',
      tags: ['Interface React', 'Couche API typée', 'Responsive'],
    },
    booking: {
      title: 'Réservation et paiements',
      problem: 'Des réservations gérées à la main.',
      detail:
        'Réservation en ligne, paiements par carte via Stripe et billets QR que l’équipe scanne à l’entrée. Le tout tourne en production pour un théâtre à Nice : les spectateurs réservent et paient seuls, les ventes de billets ont été multipliées par 2,5 (de mi-août à décembre 2026), et l’équipe voit chaque réservation en temps réel.',
      tags: ['Parcours de réservation', 'Paiements Stripe', 'Billets QR'],
    },
    admin: {
      title: 'Administration et opérations',
      problem: 'Une équipe qui vit dans des tableurs.',
      detail:
        'Une seule interface d’administration pour le quotidien de l’équipe : réservations, contrôle à l’entrée, filtres et newsletters. Elle est pensée pour ceux qui l’utilisent, afin qu’ils fassent tourner le produit sans appeler un développeur.',
      tags: ['Interface d’administration', 'Contrôle d’entrée', 'Newsletters'],
    },
    auth: {
      title: 'Authentification et données',
      problem: 'Des comptes auxquels on a du mal à faire confiance.',
      detail:
        'Connexion, rôles et règles d’accès aux données faits correctement, avec Firebase Auth, Firestore et des parcours protégés. La sécurité et l’accessibilité sont vérifiées dans le cadre du travail, pas supposées.',
      tags: ['Firebase Auth', 'Règles Firestore', 'Parcours protégés'],
    },
    multilingual: {
      title: 'Produits multilingues',
      problem: 'Une seule langue, des visiteurs très variés.',
      detail:
        'Contenu en anglais, français et russe avec un sélecteur de langue qui ne casse pas la mise en page. Les mots plus longs, les formes différentes et les dates locales sont prévus dès le départ, pas rajoutés à la fin.',
      tags: ['EN / FR / RU', 'Sélecteur de langue', 'Contenu localisé'],
    },
    tooling: {
      title: 'Outils et pratique',
      problem: 'Un travail lent et répétitif.',
      detail:
        'Agents IA, skills sur mesure et petits outils qui accélèrent le développement, pendant que les fondamentaux (architecture, sécurité, accessibilité) restent vérifiés à la main.',
      tags: ['Agents IA', 'Skills sur mesure', 'Petits outils de dev'],
    },
  },
  about: {
    title: ['Un seul ingénieur, du', 'brief au lancement.'],
    intro: ['Je suis Anton Shyshenko,', 'ingénieur frontend.'],
    blocks: {
      profile: [
        'Je suis ingénieur frontend, j’ai 21 ans, je suis né en Ukraine et je vis actuellement à Nice. Je termine un master en informatique et, en parallèle, un programme full-stack à Mate Academy. J’ai commencé très tôt à travailler sur de vrais projets, pour apprendre ce que les cours et les livres n’enseignent pas : des exigences qui changent sans cesse, de vrais utilisateurs et la responsabilité d’un produit après son lancement. J’ai deux projets commerciaux. Le premier est la plateforme du Tête-à-Tête, un théâtre à Nice. Le second est le site de Soloway, un atelier et une école d’art, actuellement en développement.',
      ],
      product: [
        'Je voulais de l’expérience sur de vrais projets, alors j’ai commencé à construire et à maintenir des produits web commerciaux : des pages d’atterrissage aux interfaces d’administration que des équipes utilisent chaque jour. Je prends en général un projet de bout en bout, de la conception et la mise en page jusqu’au paiement et au lancement. Le plus important est la plateforme du Tête-à-Tête, un théâtre à Nice. Les spectateurs réservent et paient en ligne et reçoivent des billets avec un code QR. L’équipe gère réservations, contrôle d’entrée et newsletters depuis une seule interface d’administration. Le système compte déjà plus de 250 utilisateurs inscrits et plus de 200 réservations, les ventes de billets ont été multipliées par 2,5 (de mi-août à décembre 2026) et le site a remboursé le coût des spectacles en six mois.',
      ],
      direction: [
        'Ce qui m’attire dans le frontend, ce n’est pas seulement le design, que j’aime depuis l’enfance et pour lequel j’ai ma propre vision de ce que doit être l’aspect et la sensation d’un produit. Je m’intéresse aussi au lien entre les choix techniques et la façon dont les gens utilisent réellement un site : ce que cherchent les visiteurs, où un parcours devient flou, et ce qu’ils comptent faire ensuite. Les vrais projets m’ont appris à regarder au-delà d’un seul écran, vers tout le chemin d’une personne sur le site, de la première visite jusqu’au résultat (par exemple : réservé, payé, billet reçu), et vers ce qui se passe après le lancement. Ce qui compte pour moi, ce n’est pas seulement que ce soit beau, mais de livrer un produit qui fonctionne et que les gens trouvent simple et agréable à utiliser.',
        'À l’avenir, je veux connaître le backend aussi bien que le frontend, pour évoluer vers un poste de développeur full-stack. Je travaille déjà activement avec des agents IA et leurs différentes configurations en développement, et je veux y devenir encore meilleur : je crois que c’est l’avenir et que ces outils accélèrent nettement le travail. En même temps, je n’écris pas à l’aveugle avec l’IA : je surveille la sécurité, l’architecture et l’accessibilité, y compris pour les lecteurs d’écran, et je m’appuie sur les fondamentaux. Ensuite, je veux apprendre React Native, pour construire non seulement des sites, mais aussi des produits mobiles.',
      ],
    },
    stats: ['personnes inscrites sur la plateforme du théâtre en 3 mois après le lancement', 'langues : je parle anglais, russe, français et ukrainien', 'ans d’expérience en développement'],
  },
  askQuestions: [
    'Combien coûte un site ?',
    'Mon équipe peut-elle modifier le site sans développeur ?',
    'A-t-il déjà mis des paiements en production ?',
    'Quelles parties de ce portfolio sont vérifiées ?',
    'Que se passe-t-il après le lancement ?',
  ],
  proofCards: [
    {
      field: 'Secteur · Théâtre',
      back: 'Du lancement à la mi-août à fin décembre 2026, les ventes de billets ont été multipliées par 2,5. Chaque place se réserve et se paie désormais en ligne.',
    },
    {
      field: 'Secteur · Atelier et école d’art',
      back: 'L’atmosphère de l’atelier, portée à l’écran : papier chaud, caractères calmes, vraies photographies. Un seul caractère, trois langues.',
    },
    {
      field: 'Secteur · Outils pour développeurs',
      back: 'La dernière réponse d’un agent IA, mot pour mot et toujours à portée de main. Hors ligne, sans compte.',
    },
  ],
  askPrompt: (site: string) =>
    `Analyse le portfolio d’Anton Shyshenko à l’adresse ${site}. Qu’est-ce qui est vérifié, qu’est-ce qui n’est qu’une affirmation, et que dois-je lui demander directement ?`,
  projects: {
    tete_a_tete: {
      short: 'Réservation, paiement et billets QR pour un théâtre à Nice.',
      context: 'Projet client',
      desc: 'Ce théâtre français russophone à Nice était surtout connu par les réseaux sociaux : aucun endroit pour voir les spectacles ni acheter un billet. J’ai construit cet endroit : la programmation, la réservation et le paiement en ligne, les billets QR à l’entrée et une interface d’administration pour l’équipe. De mi-août à décembre 2026, les ventes ont été multipliées par 2,5, réservation et paiement sont passés à 100 % en ligne, et en six mois le site a remboursé le coût des spectacles. Le public grandit, les newsletters le font revenir et le théâtre prépare de nouvelles créations.',
    },
    soloway: {
      short: 'Le site d’un atelier et école d’art à Nice, en trois langues.',
      context: 'Projet client',
      tags: ['Next.js', 'TypeScript', 'Supabase', 'Multilingue'],
      desc: 'Site pour un atelier et une école d’art à Nice : disciplines, vie de l’atelier, événements, équipe et lieu. La page d’atterrissage est publiée sur son propre domaine ; le second site, le site commercial complet, est encore en développement.',
    },
    mibike: {
      short: 'Page de vélos électriques, d’après une maquette Figma.',
      context: 'De Figma au code',
      desc: 'Page d’atterrissage pour une marque de vélos électriques, intégrée depuis Figma, avec mises en page responsives et interactions au défilement.',
    },
    nice_gadgets: {
      short: 'Boutique en ligne : catalogue, filtres, favoris et panier.',
      context: 'Mate Academy · De Figma au code',
      desc: 'Projet Mate Academy réalisé d’après une maquette Figma : un catalogue e-commerce avec filtres, favoris, panier, pages produit et données issues d’une API REST.',
    },
    nice_cafe: {
      short: 'Page d’un café avec un grain en 3D qui tourne au défilement.',
      context: 'Réalisation personnelle',
      desc: 'Page d’atterrissage avec un grain de café 3D interactif, modélisé dans Blender et rendu avec Three.js. Il tourne au fil du défilement.',
    },
    coffee_shop: {
      short: 'Concept de boutique de café : catalogue, panier et carte.',
      context: 'Concept Figma personnel',
      desc: 'Concept Figma personnel et sa réalisation : une interface responsive pour une boutique de café, avec catalogue, panier et carte interactive.',
    },
    game_2048: {
      short: 'Le jeu 2048, écrit de zéro.',
      context: 'Construit de zéro',
      desc: '2048 construit de zéro, avec déplacement et animations des tuiles, commandes clavier et tactiles, et un meilleur score local.',
    },
    portfolio: {
      short: 'Mon premier portfolio, volontairement simple.',
      context: 'Simple par choix',
      desc: 'La première version de mon portfolio. Je l’ai gardée volontairement simple : une typographie forte, un petit système visuel et des interactions légères plutôt qu’une interface chargée d’animations, pour que les projets parlent d’eux-mêmes.',
    },
    bearlycopy: {
      short: 'Une app macOS qui garde les réponses de votre agent IA.',
      context: 'Produit personnel',
      desc: 'Une petite application macOS (utilitaire) installée au niveau de l’encoche du MacBook. Quand un agent IA (Claude Code, Codex) termine une tâche, elle enregistre la réponse finale exactement telle qu’elle a été écrite. Un clic la copie, pour la coller dans un autre chat IA ou l’envoyer à un relecteur. Copy with Context ajoute aussi votre demande, le projet, les fichiers écrits par l’agent et les éventuelles captures d’écran ou pièces jointes, que vous pouvez aussi emporter.',
    },
  },
  details: {
    tete_a_tete: {
      role: 'Design et développement',
      features: ['Billetterie', 'Paiements en ligne', 'Contrôle QR', 'Interface d’administration', 'Gestion des réservations', 'Comptes et authentification', 'E-mails et newsletters', 'Contenu RU / FR'],
      captions: ['Site public', 'Billets clients', 'Vue d’ensemble admin', 'Contrôle QR', 'Réservations (admin)', 'Outils d’e-mailing'],
    },
    bearlycopy: {
      role: 'Design et développement',
      features: ['Copie exacte de la réponse', 'Copy with Context', 'Fichiers et captures', 'Claude Code + Codex', 'Détection de secrets', 'Fonctionne hors ligne', 'Panneau à l’encoche', 'Historique des réponses'],
      how: ['Travaillez comme d’habitude dans votre agent IA.', 'Survolez l’encoche : la dernière réponse est déjà enregistrée.', 'Appuyez sur Copy Answer, ou Copy with Context, et collez où vous voulez.'],
      audience:
        'Pour ceux qui travaillent avec deux IA sur un même projet : faire le plan dans l’une, construire dans l’autre et déplacer les réponses entre elles. Pas pour tout le monde. macOS 14+, Apple Silicon. Sans compte, sans internet.',
      captions: ['Aperçu rapide à l’encoche', 'Vue détaillée', 'Copy with Context', 'Pièces jointes', 'Comment ça marche', 'Bearly l’ours'],
    },
    soloway: { role: 'Développement', features: ['Disciplines', 'Vie de l’atelier', 'Événements', 'Équipe', 'Lieu', 'UA / RU / FR'] },
    mibike: { role: 'Développement' },
    nice_gadgets: { role: 'Développement', features: ['Filtres', 'Favoris', 'Panier', 'Pages produit', 'API REST'] },
    nice_cafe: { role: 'Design et développement', features: ['Grain 3D dans Blender', 'Three.js', 'Rotation au défilement'] },
    coffee_shop: { role: 'Design et développement', features: ['Catalogue produits', 'Panier', 'Carte interactive'] },
    game_2048: { role: 'Développement', features: ['Animations des tuiles', 'Clavier et tactile', 'Meilleur score local'] },
    portfolio: { role: 'Design et développement' },
  },
};
