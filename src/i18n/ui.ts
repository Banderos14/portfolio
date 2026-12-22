// Interface strings in three languages. English is the source and the fallback; `{name}` marks a placeholder.
// Longer copy (services, about, projects) lives in content.ts and the content.* files.

interface Entry {
  en: string;
  fr?: string;
  ru?: string;
}

export const ui = {
  // header and navigation
  'nav.wish': { en: 'Wish', fr: 'Souhait', ru: 'Желание' },
  'nav.work': { en: 'Work', fr: 'Projets', ru: 'Работы' },
  'nav.ask': { en: 'Ask', fr: 'Demander', ru: 'Спросить' },
  'nav.start': { en: 'Start a project', fr: 'Démarrer un projet', ru: 'Начать проект' },
  'nav.startShort': { en: 'Start', fr: 'Démarrer', ru: 'Начать' },
  'nav.primary': { en: 'Primary', fr: 'Principale', ru: 'Основная' },
  'nav.sections': { en: 'Sections', fr: 'Sections', ru: 'Разделы' },
  'nav.logo': { en: 'Anton Shyshenko, back to the landing page', fr: 'Anton Shyshenko, retour à l’accueil', ru: 'Anton Shyshenko, на главную' },
  'nav.back': { en: 'Portfolio', fr: 'Portfolio', ru: 'Портфолио' },
  'nav.fruit': { en: 'Choose your fruit', fr: 'Choisissez votre fruit', ru: 'Выберите фрукт' },
  'nav.fruitNote': {
    en: 'Pick a fruit: the whole site takes its colour.',
    fr: 'Choisissez un fruit : tout le site prend sa couleur.',
    ru: 'Выберите фрукт: весь сайт сменит цвет.',
  },
  'fruit.orange': { en: 'Orange', fr: 'Orange', ru: 'Апельсин' },
  'fruit.orange.line': { en: 'Juicy, sharp, round.', fr: 'Juteuse, vive, ronde.', ru: 'Сочный, яркий, круглый.' },
  'fruit.watermelon': { en: 'Watermelon', fr: 'Pastèque', ru: 'Арбуз' },
  'fruit.watermelon.line': { en: 'Loud, cold, summer.', fr: 'Éclatante, fraîche, estivale.', ru: 'Громкий, холодный, летний.' },
  'fruit.kiwi': { en: 'Kiwi', fr: 'Kiwi', ru: 'Киви' },
  'fruit.kiwi.line': { en: 'Fuzzy outside, green inside.', fr: 'Duveteux dehors, vert dedans.', ru: 'Пушистый снаружи, зелёный внутри.' },
  'fruit.orange.the': { en: 'the orange', fr: 'l’orange', ru: 'апельсин' },
  'fruit.watermelon.the': { en: 'the watermelon', fr: 'la pastèque', ru: 'арбуз' },
  'fruit.kiwi.the': { en: 'the kiwi', fr: 'le kiwi', ru: 'киви' },

  // wish page
  'wish.title': { en: 'Wish of the day', fr: 'Souhait du jour', ru: 'Желание дня' },
  'wish.dragHint': { en: 'Drag a sticker onto {fruit}.', fr: 'Glisse un autocollant sur {fruit}.', ru: 'Перетащи стикер на {fruit}.' },
  'wish.turnHint': {
    en: 'Turn {fruit} to stick on the other side.',
    fr: 'Tourne {fruit} pour coller de l’autre côté.',
    ru: 'Поверни {fruit}, чтобы приклеить стикер с другой стороны.',
  },
  'wish.stickLabel': { en: 'Stick “{label}” on {fruit}', fr: 'Coller « {label} » sur {fruit}', ru: 'Наклеить «{label}» на {fruit}' },
  'wish.get': { en: 'Get today’s wish', fr: 'Obtenir le souhait du jour', ru: 'Получить желание дня' },
  'wish.reset': { en: 'Reset', fr: 'Réinitialiser', ru: 'Сбросить' },
  'juicer.back': { en: 'Back', fr: 'Retour', ru: 'Назад' },
  'juicer.skip': { en: 'Skip', fr: 'Passer', ru: 'Пропустить' },
  'juicer.contact': { en: 'Contact Anton', fr: 'Contacter Anton', ru: 'Написать Антону' },
  'juicer.drag': { en: 'Drag to turn the can', fr: 'Glisse pour faire tourner la canette', ru: 'Потяни, чтобы повернуть банку' },
  'juicer.again': { en: 'Another wish', fr: 'Un autre souhait', ru: 'Ещё одно желание' },

  'lang.label': { en: 'Language', fr: 'Langue', ru: 'Язык' },

  // sections (footer links)
  'sec.work': { en: 'Work', fr: 'Projets', ru: 'Работы' },
  'sec.services': { en: 'Services', fr: 'Services', ru: 'Услуги' },
  'sec.about': { en: 'About', fr: 'À propos', ru: 'Обо мне' },
  'sec.ask': { en: 'Ask', fr: 'Demander', ru: 'Спросить' },
  'sec.contact': { en: 'Contact', fr: 'Contact', ru: 'Контакты' },

  // hero and reel
  'hero.intro': { en: 'Intro', fr: 'Introduction', ru: 'Вступление' },
  'hero.scroll': { en: 'Scroll', fr: 'Défiler', ru: 'Вниз' },
  'hero.scrollDown': { en: 'Scroll down', fr: 'Défiler vers le bas', ru: 'Прокрутить вниз' },
  'reel.label': { en: 'Showreel', fr: 'Showreel', ru: 'Шоурил' },
  'reel.selected': { en: 'Selected work', fr: 'Projets sélectionnés', ru: 'Избранные работы' },
  'cursor.open': { en: 'OPEN', fr: 'OUVRIR', ru: 'ОТКРЫТЬ' },
  'cursor.close': { en: 'CLOSE', fr: 'FERMER', ru: 'ЗАКРЫТЬ' },
  'cursor.drag': { en: 'DRAG', fr: 'GLISSER', ru: 'ТЯНИ' },
  'cursor.view': { en: 'VIEW', fr: 'VOIR', ru: 'СМОТРЕТЬ' },

  // projects
  'cases.title': { en: 'Real projects. One job each.', fr: 'De vrais projets. Une mission chacun.', ru: 'Настоящие проекты. У каждого своя задача.' },
  'cases.overview': { en: 'Overview', fr: 'Vue d’ensemble', ru: 'Обзор' },
  'cases.toggleOpen': { en: '{title}: open details', fr: '{title} : ouvrir les détails', ru: '{title}: открыть подробности' },
  'cases.toggleClose': { en: '{title}: close', fr: '{title} : fermer', ru: '{title}: закрыть' },
  'cases.close': { en: 'Close', fr: 'Fermer', ru: 'Закрыть' },
  'cases.whatItDoes': { en: 'What it does', fr: 'Ce que ça fait', ru: 'Что он делает' },
  'cases.builtWith': { en: 'Built with', fr: 'Réalisé avec', ru: 'Технологии' },
  'cases.liveSite': { en: 'Live site', fr: 'Site en ligne', ru: 'Сайт' },
  'cases.source': { en: 'Source', fr: 'Code source', ru: 'Исходники' },
  'cases.notPublic': { en: 'Not public yet', fr: 'Pas encore public', ru: 'Пока не опубликован' },
  'cases.openSite': { en: 'Open site', fr: 'Ouvrir le site', ru: 'Открыть сайт' },
  'cases.nextProject': { en: 'Next project', fr: 'Projet suivant', ru: 'Следующий проект' },
  'cases.openLive': { en: '{title}: open the live site', fr: '{title} : ouvrir le site en ligne', ru: '{title}: открыть сайт' },
  'cases.openGithub': { en: '{title}: source code on GitHub', fr: '{title} : code source sur GitHub', ru: '{title}: исходный код на GitHub' },
  'cases.githubTitle': { en: 'Source on GitHub', fr: 'Code source sur GitHub', ru: 'Исходники на GitHub' },
  'cases.details': { en: '{title}: details and gallery', fr: '{title} : détails et galerie', ru: '{title}: подробности и галерея' },
  'status.In production': { en: 'In production', fr: 'En production', ru: 'В продакшене' },
  'status.In development': { en: 'In development', fr: 'En développement', ru: 'В разработке' },
  'status.Live': { en: 'Live', fr: 'En ligne', ru: 'Онлайн' },
  'status.Concept': { en: 'Concept', fr: 'Concept', ru: 'Концепт' },
  'status.macOS app': { en: 'macOS app', fr: 'App macOS', ru: 'Приложение macOS' },
  'statusNote.In production': { en: 'live and in use', fr: 'en ligne et utilisé', ru: 'работает и используется' },
  'statusNote.In development': { en: 'being built right now', fr: 'en cours de réalisation', ru: 'создаётся прямо сейчас' },
  'statusNote.Live': { en: 'live and in use', fr: 'en ligne et utilisé', ru: 'работает и используется' },
  'statusNote.Concept': { en: 'a design concept', fr: 'un concept de design', ru: 'дизайн-концепт' },
  'statusNote.macOS app': { en: 'a desktop app', fr: 'une application de bureau', ru: 'десктопное приложение' },

  // all-work page
  'works.title': { en: 'All work.', fr: 'Tous les projets.', ru: 'Все работы.' },
  'works.close': { en: 'Close', fr: 'Fermer', ru: 'Закрыть' },
  'works.core': { en: 'Core systems', fr: 'Systèmes clés', ru: 'Ключевые системы' },
  'works.how': { en: 'How it works', fr: 'Comment ça marche', ru: 'Как это работает' },
  'works.who': { en: 'Who it is for', fr: 'Pour qui', ru: 'Для кого' },
  'works.more': { en: 'Details and gallery', fr: 'Détails et galerie', ru: 'Подробности и галерея' },
  'works.repos': { en: 'Smaller things, on GitHub', fr: 'Plus petits projets, sur GitHub', ru: 'Проекты поменьше, на GitHub' },
  'works.elsewhere': { en: 'Elsewhere', fr: 'Ailleurs', ru: 'В других местах' },
  'works.open': { en: 'Open', fr: 'Ouvrir', ru: 'Открыть' },
  'works.ctaLine1': { en: 'Let’s make the', fr: 'Faisons le', ru: 'Давайте сделаем' },
  'works.ctaLine2': { en: 'next one together.', fr: 'prochain ensemble.', ru: 'следующий вместе.' },

  // services
  'services.title': { en: 'Start where you are', fr: 'Partez de là où vous êtes', ru: 'Начните с того, что есть' },
  'services.lede': {
    en: 'Nobody comes to me for “a website”. They come with a booking that is still done by hand, an admin panel nobody can use, a screen that confuses people. Here are the problems I fix, and how.',
    fr: 'Personne ne vient me voir pour « un site web ». On vient avec une réservation encore faite à la main, une interface d’administration que personne ne sait utiliser, un écran qui déroute les gens. Voici les problèmes que je résous, et comment.',
    ru: 'Никто не приходит ко мне за «сайтом». Приходят с бронированием, которое до сих пор ведётся вручную, с админкой, в которой никто не разберётся, с экраном, который сбивает людей с толку. Вот проблемы, которые я решаю, и как.',
  },

  // proof
  'proof.title1': { en: 'In their words,', fr: 'Dans leurs mots,', ru: 'Их словами,' },
  'proof.title2': { en: 'not mine.', fr: 'pas dans les miens.', ru: 'не моими.' },
  'proof.turn': { en: 'Turn over', fr: 'Retourner', ru: 'Перевернуть' },
  'proof.turnLabel': { en: '{name}: turn over', fr: '{name} : retourner la carte', ru: '{name}: перевернуть карточку' },

  // about
  'about.profile': { en: 'Profile', fr: 'Profil', ru: 'Профиль' },
  'about.product': { en: 'Product work', fr: 'Travail produit', ru: 'Работа над продуктами' },
  'about.direction': { en: 'Direction', fr: 'Direction', ru: 'Направление' },
  'about.cta': { en: 'Ask about working together', fr: 'Parlons de notre collaboration', ru: 'Обсудить сотрудничество' },
  'about.portrait': { en: 'Anton Shyshenko', fr: 'Anton Shyshenko', ru: 'Anton Shyshenko' },
  'about.newTab': { en: '{name} (opens in a new tab)', fr: '{name} (s’ouvre dans un nouvel onglet)', ru: '{name} (откроется в новой вкладке)' },
  'group.frontend': { en: 'Frontend', fr: 'Frontend', ru: 'Фронтенд' },
  'group.backend': { en: 'Backend', fr: 'Backend', ru: 'Бэкенд' },
  'group.motion': { en: '3D & motion', fr: '3D et animation', ru: '3D и анимация' },
  'group.tools': { en: 'Tools', fr: 'Outils', ru: 'Инструменты' },
  'group.communication': { en: 'Communication', fr: 'Communication', ru: 'Связь' },

  // ask
  'ask.w1': { en: 'Ask', fr: 'Demandez', ru: 'Спросите' },
  'ask.w2': { en: 'your', fr: 'à votre', ru: 'свой' },
  'ask.w3': { en: 'AI', fr: 'IA', ru: 'ИИ' },
  'ask.w4': { en: 'about', fr: 'ce qu’elle', ru: 'обо' },
  'ask.w5': { en: 'me.', fr: 'pense de moi.', ru: 'мне.' },
  'ask.lede': { en: 'Choose your AI. It reads my site and answers.', fr: 'Choisissez votre IA. Elle lit mon site et répond.', ru: 'Выберите свой ИИ. Он прочитает мой сайт и ответит.' },
  'ask.question': { en: 'Your question', fr: 'Votre question', ru: 'Ваш вопрос' },
  'ask.sendTo': { en: 'Send to', fr: 'Envoyer à', ru: 'Отправить в' },
  'ask.copied': { en: 'Copied', fr: 'Copié', ru: 'Скопировано' },
  'ask.copy': { en: 'Copy prompt', fr: 'Copier le prompt', ru: 'Скопировать запрос' },
  'ask.note': {
    en: 'Opens in a new tab. Nothing is stored on this site.',
    fr: 'S’ouvre dans un nouvel onglet. Rien n’est stocké sur ce site.',
    ru: 'Откроется в новой вкладке. На этом сайте ничего не сохраняется.',
  },
  'ask.dock': { en: 'Ask AI about Anton', fr: 'Demandez à l’IA sur Anton', ru: 'Спросите ИИ об Антоне' },
  'ask.context': { en: 'Context', fr: 'Contexte', ru: 'Контекст' },

  // contact
  'contact.title': { en: 'Send a link.', fr: 'Envoyez un lien.', ru: 'Пришлите ссылку.' },
  'contact.lede': {
    en: 'Your Figma file, your current site, or a project you want built. Send it, and we’ll talk through what it needs.',
    fr: 'Votre fichier Figma, votre site actuel ou un projet à réaliser. Envoyez-le, et nous verrons ensemble ce qu’il faut.',
    ru: 'Ваш файл Figma, ваш нынешний сайт или проект, который нужно сделать. Пришлите его, и мы обсудим, что для него нужно.',
  },
  'contact.name': { en: 'Name', fr: 'Nom', ru: 'Имя' },
  'contact.namePh': { en: 'Your name', fr: 'Votre nom', ru: 'Ваше имя' },
  'contact.email': { en: 'Email', fr: 'E-mail', ru: 'Эл. почта' },
  'contact.emailPh': { en: 'Your email', fr: 'Votre e-mail', ru: 'Ваша почта' },
  'contact.link': { en: 'Link', fr: 'Lien', ru: 'Ссылка' },
  'contact.linkPh': { en: 'Figma file, current site or a project', fr: 'Fichier Figma, site actuel ou projet', ru: 'Файл Figma, нынешний сайт или проект' },
  'contact.message': { en: 'Message', fr: 'Message', ru: 'Сообщение' },
  'contact.messagePh': { en: 'What should the new site do better?', fr: 'Que doit faire de mieux le nouveau site ?', ru: 'Что новый сайт должен делать лучше?' },
  'contact.consent': {
    en: 'I agree that my message is used to reply to me. Nothing is stored in this prototype.',
    fr: 'J’accepte que mon message serve à me répondre. Rien n’est enregistré dans ce prototype.',
    ru: 'Я согласен, что моё сообщение используется для ответа мне. В этом прототипе ничего не сохраняется.',
  },
  'contact.submit': { en: 'Start the conversation', fr: 'Lancer la conversation', ru: 'Начать разговор' },
  'contact.sent': {
    en: 'Prototype: nothing was sent. Write to {email}.',
    fr: 'Prototype : rien n’a été envoyé. Écrivez à {email}.',
    ru: 'Прототип: ничего не отправлено. Напишите на {email}.',
  },

  // footer
  'footer.talk': { en: 'LET’S TALK', fr: 'PARLONS-EN', ru: 'ДАВАЙТЕ ПОГОВОРИМ' },
  'footer.lookMeUp': { en: 'Look me up on AI', fr: 'Cherchez-moi sur une IA', ru: 'Найдите меня через ИИ' },
  'footer.note1': {
    en: 'Opens your own assistant with a review prompt about Anton: what is verified, what is a claim, what to ask him directly.',
    fr: 'Ouvre votre propre assistant avec une demande d’analyse sur Anton : ce qui est vérifié, ce qui est déclaratif, ce qu’il faut lui demander directement.',
    ru: 'Откроет вашего ассистента с запросом об Антоне: что подтверждено, что лишь заявлено и что спросить у него напрямую.',
  },
  'footer.note2': { en: 'His public facts only, nothing invented.', fr: 'Uniquement des faits publics, rien d’inventé.', ru: 'Только открытые факты, ничего выдуманного.' },
  'footer.social': { en: 'Social Media', fr: 'Réseaux sociaux', ru: 'Соцсети' },
  'footer.reply': { en: 'Reply within a few hours', fr: 'Réponse sous quelques heures', ru: 'Отвечаю в течение нескольких часов' },
  'footer.noPay': {
    en: 'No payments, no orders: a personal portfolio',
    fr: 'Ni paiements ni commandes : un portfolio personnel',
    ru: 'Без платежей и заказов: личное портфолио',
  },
  'footer.role': { en: 'Frontend engineer · Nice, France', fr: 'Ingénieur frontend · Nice, France', ru: 'Фронтенд-инженер · Ницца, Франция' },
  'footer.kinds1': { en: 'SaaS, ecommerce, booking systems,', fr: 'SaaS, e-commerce, systèmes de réservation,', ru: 'SaaS, интернет-магазины, системы бронирования,' },
  'footer.kinds2': { en: 'admin panels, landing pages', fr: 'interfaces d’administration, pages d’atterrissage', ru: 'админки, лендинги' },
  'footer.credit': {
    en: 'Designed and built by Anton Shyshenko · Prototype: fruit theme',
    fr: 'Conçu et réalisé par Anton Shyshenko · Prototype : thème fruits',
    ru: 'Дизайн и вёрстка: Anton Shyshenko · Прототип: фруктовая тема',
  },

  // page title and description (the tab, search results and link previews)
  'meta.title': { en: 'Anton Shyshenko — Frontend Engineer in Nice', fr: 'Anton Shyshenko — Ingénieur frontend à Nice', ru: 'Anton Shyshenko — фронтенд-инженер в Ницце' },
  'meta.description': {
    en: 'Frontend engineer in Nice, France. I build web products end to end — booking systems, payments, admin panels — and stay for what happens after launch.',
    fr: 'Ingénieur frontend à Nice, France. Je construis des produits web de bout en bout — réservation, paiements, interfaces d’administration — et je reste pour l’après-lancement.',
    ru: 'Фронтенд-инженер в Ницце, Франция. Делаю веб-продукты от начала до конца — бронирование, платежи, админки — и остаюсь, когда сайт уже запущен.',
  },

  // misc
  'loading': { en: 'Loading', fr: 'Chargement', ru: 'Загрузка' },
} as const satisfies Record<string, Entry>;

export type UiKey = keyof typeof ui;
