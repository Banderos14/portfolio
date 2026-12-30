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
  'nav.startShort': { en: 'Start', fr: 'Contact', ru: 'Написать' },
  'nav.primary': { en: 'Primary', fr: 'Principale', ru: 'Основная' },
  'nav.sections': { en: 'Sections', fr: 'Sections', ru: 'Разделы' },
  'nav.logo': { en: 'Anton Shyshenko, back to the landing page', fr: 'Anton Shyshenko, retour à l’accueil', ru: 'Anton Shyshenko, на главную' },
  'nav.menu': { en: 'Menu', fr: 'Menu', ru: 'Меню' },
  'nav.back': { en: 'Back', fr: 'Retour', ru: 'Назад' },
  'nav.home': { en: 'Home', fr: 'Accueil', ru: 'Главная' },
  'nav.fruit': { en: 'Choose your fruit', fr: 'Choisissez votre fruit', ru: 'Выберите фрукт' },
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
  'wish.title': { en: 'Make a wish for your day', fr: 'Fais un vœu pour ta journée', ru: 'Загадай свой день' },
  'wish.dragHint': { en: 'Pick the stickers you like and put them on {fruit}. In return you get a can with a wish for your day.', fr: 'Choisis les autocollants qui te plaisent et colle-les sur {fruit}. En retour, une canette avec un vœu pour ta journée.', ru: 'Выбери стикеры, которые нравятся, и наклей на {fruit}. В ответ получишь банку с пожеланием на день.' },
  'wish.peel': { en: 'Take off: {label}', fr: 'Décoller : {label}', ru: 'Снять: {label}' },
  'wish.stickLabel': { en: 'Stick on {fruit}: {label}', fr: 'Coller sur {fruit} : {label}', ru: 'Наклеить на {fruit}: {label}' },
  'wish.get': { en: 'Get my wish', fr: 'Voir mon vœu', ru: 'Моё пожелание' },
  'wish.reset': { en: 'Reset', fr: 'Réinitialiser', ru: 'Сбросить' },
  'juicer.back': { en: 'Back', fr: 'Retour', ru: 'Назад' },
  'juicer.skip': { en: 'Skip', fr: 'Passer', ru: 'Пропустить' },
  'juicer.contact': { en: 'Send it to Anton', fr: 'L’envoyer à Anton', ru: 'Отправить Антону' },
  'juicer.drag': { en: 'Drag to turn the can', fr: 'Glisse pour faire tourner la canette', ru: 'Потяни, чтобы повернуть банку' },
  'juicer.secret': {
    en: 'Secret mixes of 2, 3 and 4 stickers make a bronze, a silver and a gold can. Found {n} of {all}.',
    fr: 'Des mélanges secrets de 2, 3 et 4 autocollants donnent une canette de bronze, d’argent et d’or. Trouvés : {n} sur {all}.',
    ru: 'Тайные наборы из 2, 3 и 4 стикеров дают бронзовую, серебряную и золотую банку. Найдено {n} из {all}.',
  },
  'juicer.gold': {
    en: 'Secret recipe “{name}”. Found {n} of {all}.',
    fr: 'Recette secrète « {name} ». Trouvées : {n} sur {all}.',
    ru: 'Тайный рецепт «{name}». Найдено {n} из {all}.',
  },
  'juicer.goldAll': {
    en: 'Secret recipe “{name}”. You have found all {all}!',
    fr: 'Recette secrète « {name} ». Tu as trouvé les {all} !',
    ru: 'Тайный рецепт «{name}». Найдены все {all}!',
  },
  'juicer.recipe': { en: 'Secret recipe no. {n}', fr: 'Recette secrète n° {n}', ru: 'Тайный рецепт № {n}' },
  'juicer.mix': { en: 'A mix of {n} stickers', fr: 'Un mélange de {n} autocollants', ru: 'Стикеров в наборе: {n}' },
  'juicer.again': { en: 'Another can', fr: 'Une autre canette', ru: 'Ещё одна банка' },

  'lang.label': { en: 'Language', fr: 'Langue', ru: 'Язык' },

  // sections (footer links)
  'sec.work': { en: 'Work', fr: 'Projets', ru: 'Работы' },
  'sec.services': { en: 'Services', fr: 'Services', ru: 'Услуги' },
  'sec.about': { en: 'About', fr: 'À propos', ru: 'Обо мне' },
  'sec.ask': { en: 'Ask', fr: 'Demander', ru: 'Спросить' },
  'sec.contact': { en: 'Contact', fr: 'Contact', ru: 'Контакты' },

  // hero and reel
  'hero.intro': { en: 'Intro', fr: 'Introduction', ru: 'Вступление' },
  'hero.work': { en: 'See the work', fr: 'Voir les projets', ru: 'Смотреть работы' },
  'hero.pick': { en: 'Pick the site’s colour', fr: 'Choisissez la couleur du site', ru: 'Выберите цвет сайта' },
  'hero.scroll': { en: 'Scroll', fr: 'Défiler', ru: 'Вниз' },
  'hero.scrollDown': { en: 'Scroll down', fr: 'Défiler vers le bas', ru: 'Прокрутить вниз' },
  'reel.selected': { en: 'Selected work', fr: 'Projets sélectionnés', ru: 'Избранные работы' },
  'cursor.open': { en: 'OPEN', fr: 'OUVRIR', ru: 'ОТКРЫТЬ' },
  'cursor.close': { en: 'CLOSE', fr: 'FERMER', ru: 'ЗАКРЫТЬ' },
  'cursor.drag': { en: 'DRAG', fr: 'GLISSER', ru: 'ТЯНИ' },
  'cursor.view': { en: 'VIEW', fr: 'VOIR', ru: 'СМОТРЕТЬ' },

  // projects
  'cases.title': { en: 'Real projects. One job each.', fr: 'De vrais projets. Une mission chacun.', ru: 'Настоящие проекты. У каждого своя задача.' },
  'project.kind': { en: 'Project', fr: 'Projet', ru: 'Проект' },
  'project.year': { en: 'Year', fr: 'Année', ru: 'Год' },
  'project.role': { en: 'Role', fr: 'Rôle', ru: 'Роль' },
  'project.why': { en: 'Why', fr: 'Pourquoi', ru: 'Зачем' },
  'project.built': { en: 'How it is built', fr: 'Comment c’est fait', ru: 'Как устроено' },
  'project.result': { en: 'The result', fr: 'Le résultat', ru: 'Результат' },
  'project.status': { en: 'Status', fr: 'Statut', ru: 'Статус' },
  'wish.loading': { en: 'Loading…', fr: 'Chargement…', ru: 'Загрузка…' },
  // on a phone or a tablet, where nothing can be hovered
  'touch.try': { en: 'Try the site', fr: 'Essayer le site', ru: 'Открыть вживую' },
  'touch.look': { en: 'Open', fr: 'Ouvrir', ru: 'Смотреть' },
  'live.desktop': { en: 'On a computer', fr: 'Sur ordinateur', ru: 'На компьютере' },
  'live.tablet': { en: 'On a tablet', fr: 'Sur tablette', ru: 'На планшете' },
  'live.phone': { en: 'On a phone', fr: 'Sur téléphone', ru: 'На телефоне' },
  'live.device': { en: 'How the site is shown', fr: 'Affichage du site', ru: 'Как показать сайт' },
  'live.site': { en: '{title}, the site itself', fr: '{title}, le site lui-même', ru: '{title}, сам сайт' },
  'live.hint': { en: 'This is the working site. Scroll it and press anything', fr: 'C’est le vrai site. Faites défiler et cliquez où vous voulez', ru: 'Это рабочий сайт. Листайте и нажимайте прямо здесь' },
  'live.hintTouch': { en: 'This is the working site. Tap it, then scroll', fr: 'C’est le vrai site. Touchez-le, puis faites défiler', ru: 'Это рабочий сайт. Коснитесь его и листайте' },
  'live.test': { en: 'The account is a test one: change anything, the real site stays as it is', fr: 'Le compte est un compte de test : modifiez tout, le vrai site ne change pas', ru: 'Аккаунт тестовый: меняйте что угодно, на настоящем сайте ничего не сохранится' },
  'live.mac': { en: 'The app itself on a MacBook. Watch, or point at the notch and press anything', fr: 'L’app elle-même sur un MacBook. Regardez, ou survolez l’encoche et cliquez', ru: 'Приложение на MacBook. Смотрите или наведите на вырез и нажимайте' },
  'live.macTouch': { en: 'The app itself on a MacBook. Watch, or tap the notch and press anything', fr: 'L’app elle-même sur un MacBook. Regardez, ou touchez l’encoche', ru: 'Приложение на MacBook. Смотрите или нажмите на вырез' },
  'live.play': { en: 'Play right here: the first arrow starts the game', fr: 'Jouez ici même : la première flèche lance la partie', ru: 'Играйте прямо здесь: первая же стрелка начнёт игру' },
  'live.playTouch': { en: 'Play right here, with swipes or with these keys', fr: 'Jouez ici même, en balayant ou avec ces touches', ru: 'Играйте прямо здесь, свайпами или этими клавишами' },
  'keys.title': { en: 'Arrow keys', fr: 'Touches fléchées', ru: 'Стрелки' },
  'keys.hint': { en: 'Play with the arrows on your keyboard, or press them here', fr: 'Jouez avec les flèches du clavier, ou appuyez ici', ru: 'Играйте стрелками на клавиатуре или нажимайте их здесь' },
  'keys.up': { en: 'Up', fr: 'Haut', ru: 'Вверх' },
  'keys.down': { en: 'Down', fr: 'Bas', ru: 'Вниз' },
  'keys.left': { en: 'Left', fr: 'Gauche', ru: 'Влево' },
  'keys.right': { en: 'Right', fr: 'Droite', ru: 'Вправо' },
  'cases.all': { en: 'All work', fr: 'Tous les projets', ru: 'Все работы' },
  'cases.rest': { en: 'More projects are on the Work page', fr: 'D’autres projets sur la page Projets', ru: 'Больше проектов на странице «Работы»' },
  'cases.more': { en: 'Read more', fr: 'En savoir plus', ru: 'Подробнее' },
  'cases.whatItDoes': { en: 'What it does', fr: 'Fonctionnalités', ru: 'Что умеет' },
  'cases.builtWith': { en: 'Built with', fr: 'Réalisé avec', ru: 'Технологии' },
  'cases.notPublic': { en: 'Not public yet', fr: 'Pas encore public', ru: 'Пока не опубликован' },
  'cases.openSite': { en: 'Open site', fr: 'Ouvrir le site', ru: 'Открыть сайт' },
  'cases.details': { en: '{title}: details and gallery', fr: '{title} : détails et galerie', ru: '{title}: подробности и галерея' },
  'status.In production': { en: 'In production', fr: 'En production', ru: 'В продакшене' },
  'status.In development': { en: 'In development', fr: 'En développement', ru: 'В разработке' },
  'status.Live': { en: 'Live', fr: 'En ligne', ru: 'Онлайн' },
  'status.Concept': { en: 'Concept', fr: 'Concept', ru: 'Концепт' },
  'status.macOS app': { en: 'macOS app', fr: 'App macOS', ru: 'Приложение macOS' },

  // all-work page
  'works.close': { en: 'Close', fr: 'Fermer', ru: 'Закрыть' },
  'gallery.title': { en: 'A film and screens', fr: 'Film et écrans', ru: 'Ролик и экраны' },
  'gallery.film': { en: 'The film about the site', fr: 'Le film du site', ru: 'Ролик о сайте' },
  'gallery.more': { en: '{n} more', fr: 'Encore {n}', ru: 'Ещё {n}' },
  'gallery.next': { en: 'Next', fr: 'Suivant', ru: 'Дальше' },
  'gallery.back': { en: 'Previous', fr: 'Précédent', ru: 'Назад' },
  'works.title': { en: 'All work.', fr: 'Tous les projets.', ru: 'Все работы.' },
  'works.how': { en: 'How it works', fr: 'Comment ça marche', ru: 'Как это работает' },
  'works.who': { en: 'Who it is for', fr: 'Pour qui', ru: 'Для кого' },
  'works.ctaLine1': { en: 'Let’s make the', fr: 'Faisons', ru: 'Давайте сделаем' },
  'works.ctaLine2': { en: 'next one together.', fr: 'le prochain ensemble.', ru: 'следующий вместе.' },

  // services
  'services.title': { en: 'Start where you are', fr: 'Partez de là où vous êtes', ru: 'Начните с того, что есть' },
  'services.lede': {
    en: 'The word “website” has long meant more than a landing page. It is also a CRM system, online booking, a shop. People want something new and modern, and a site they can run themselves: see requests, look after clients, change what is on the page. Open the line that sounds like you: what I do about it, and where I have already done it.',
    fr: 'Le mot « site » ne veut plus dire seulement une landing page. C’est aussi un CRM, une réservation en ligne, une boutique. On veut quelque chose de neuf et de moderne, et un site que l’on gère soi-même : voir les demandes, suivre ses clients, changer le contenu. Ouvrez la ligne qui vous ressemble : ce que je fais, et où je l’ai déjà fait.',
    ru: 'Слово «сайт» давно означает не только лендинг. Это и CRM-система, и онлайн-бронирование, и магазин. Людям хочется нового и современного, а ещё чтобы сайтом можно было управлять самим: видеть заявки, вести клиентов, менять содержимое. Откройте строку, которая похожа на вашу ситуацию: что я с этим делаю и где уже сделал.',
  },
  'services.here': { en: 'Wish, on this site', fr: 'Souhait, sur ce site', ru: '«Желание» на этом сайте' },
  'services.proof': { en: 'Already done:', fr: 'Déjà réalisé :', ru: 'Уже сделано:' },

  // proof
  'proof.title1': { en: 'The results talk,', fr: 'Les résultats parlent,', ru: 'Говорят результаты,' },
  'proof.title2': { en: 'not me.', fr: 'pas moi.', ru: 'а не я.' },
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
  'ask.note': {
    en: 'Opens in a new tab. Nothing is stored on this site.',
    fr: 'S’ouvre dans un nouvel onglet. Rien n’est stocké sur ce site.',
    ru: 'Откроется в новой вкладке. На этом сайте ничего не сохраняется.',
  },
  'ask.dockShort': { en: 'Ask AI', fr: 'IA', ru: 'Спросить ИИ' },
  'ask.dock': { en: 'Ask AI about Anton', fr: 'Interrogez l’IA sur Anton', ru: 'Спросите ИИ об Антоне' },
  'ask.context': { en: 'Context', fr: 'Contexte', ru: 'Контекст' },

  // contact
  'contact.title': { en: 'Send a link.', fr: 'Envoyez un lien.', ru: 'Пришлите ссылку.' },
  'contact.lede': {
    en: 'Need a new site, or a better one? Send your Figma file, your current site or a few words about the idea. I’ll reply by email with where to start and what it will take.',
    fr: 'Un nouveau site, ou un meilleur ? Envoyez votre fichier Figma, votre site actuel ou quelques mots sur l’idée. Je répondrai par e-mail : par où commencer et ce qu’il faudra.',
    ru: 'Нужен новый сайт или хочется улучшить нынешний? Пришлите макет в Figma, ссылку на сайт или пару слов об идее. Я отвечу на почту: с чего начать и что для этого понадобится.',
  },
  'contact.name': { en: 'Name', fr: 'Nom', ru: 'Имя' },
  'contact.namePh': { en: 'Your name', fr: 'Votre nom', ru: 'Ваше имя' },
  'contact.email': { en: 'Email', fr: 'E-mail', ru: 'Эл. почта' },
  'contact.emailPh': { en: 'Your email', fr: 'Votre e-mail', ru: 'Ваша почта' },
  'contact.link': { en: 'Link, if you have one', fr: 'Lien, si vous en avez un', ru: 'Ссылка, если есть' },
  'contact.linkPh': { en: 'Figma file, current site or a project', fr: 'Fichier Figma, site actuel ou projet', ru: 'Файл Figma, нынешний сайт или проект' },
  'contact.attach': { en: 'Attach files', fr: 'Joindre des fichiers', ru: 'Прикрепить файлы' },
  'contact.fileDrop': { en: 'Remove {name}', fr: 'Retirer {name}', ru: 'Убрать {name}' },
  'contact.fileLimit': { en: 'Up to 5 files, 5 MB each.', fr: 'Jusqu’à 5 fichiers, 5 Mo chacun.', ru: 'До 5 файлов, каждый до 5 МБ.' },
  'contact.message': { en: 'Message', fr: 'Message', ru: 'Сообщение' },
  'contact.messagePh': { en: 'What should the new site do better?', fr: 'Que doit faire de mieux le nouveau site ?', ru: 'Что новый сайт должен делать лучше?' },
  'contact.consent': {
    en: 'I agree that my message is used to reply to me.',
    fr: 'J’accepte que mon message serve à me répondre.',
    ru: 'Я согласен, что моё сообщение используется для ответа мне.',
  },
  'contact.order': { en: 'From your can', fr: 'De votre canette', ru: 'Из вашей банки' },
  'contact.orderText': { en: 'What matters for my site: {text}.', fr: 'Ce qui compte pour mon site : {text}.', ru: 'Для моего сайта важно: {text}.' },
  'contact.orderDrop': { en: 'Remove', fr: 'Retirer', ru: 'Убрать' },
  'contact.submit': { en: 'Start the conversation', fr: 'Lancer la conversation', ru: 'Начать разговор' },
  'contact.sending': { en: 'Sending…', fr: 'Envoi…', ru: 'Отправляю…' },
  'contact.sent': { en: 'Sent. I’ll reply by email.', fr: 'Envoyé. Je répondrai par e-mail.', ru: 'Отправлено. Отвечу на почту.' },
  'contact.sentNoFiles': {
    en: 'Your message is sent, but the files did not go through. Please send them to {email}.',
    fr: 'Votre message est envoyé, mais pas les fichiers. Envoyez-les à {email}.',
    ru: 'Сообщение отправлено, а файлы не прошли. Пришлите их, пожалуйста, на {email}.',
  },
  'contact.failed': {
    en: 'It didn’t go through. Try again, or write to {email}.',
    fr: 'L’envoi a échoué. Réessayez ou écrivez à {email}.',
    ru: 'Не отправилось. Попробуйте ещё раз или напишите на {email}.',
  },
  'contact.mailApp': {
    en: 'Your mail app should open with the message ready. If it doesn’t, write to {email}.',
    fr: 'Votre messagerie devrait s’ouvrir avec le message prêt. Sinon, écrivez à {email}.',
    ru: 'Должна открыться ваша почта с готовым письмом. Если нет, напишите на {email}.',
  },

  // privacy and terms
  'terms.title': { en: 'Privacy and Terms', fr: 'Confidentialité et conditions', ru: 'Конфиденциальность и условия' },
  'terms.short': { en: 'Terms', fr: 'Conditions', ru: 'Условия' },
  'terms.how': { en: 'How your data is used', fr: 'Comment vos données sont utilisées', ru: 'Как используются ваши данные' },

  // footer
  'footer.talk': { en: 'LET’S TALK', fr: 'PARLONS-EN', ru: 'ПОГОВОРИМ' },
  'footer.lookMeUp': { en: 'Look me up on AI', fr: 'Cherchez-moi sur une IA', ru: 'Найдите меня через ИИ' },
  'footer.note1': {
    en: 'Opens your own assistant with a question about me: what is verified, what is only a claim, and what to ask me directly.',
    fr: 'Ouvre votre propre assistant avec une question sur moi : ce qui est vérifié, ce qui est seulement déclaré et ce qu’il faut me demander directement.',
    ru: 'Откроет вашего ассистента с запросом обо мне: что подтверждено, что лишь заявлено и что спросить у меня напрямую.',
  },
  'footer.note2': { en: 'Public facts only, nothing invented.', fr: 'Uniquement des faits publics, rien d’inventé.', ru: 'Только открытые факты, ничего выдуманного.' },
  'footer.social': { en: 'Social Media', fr: 'Réseaux sociaux', ru: 'Соцсети' },
  'footer.reply': { en: 'Reply within a few hours', fr: 'Réponse sous quelques heures', ru: 'Отвечаю в течение нескольких часов' },
  'footer.role': { en: 'Full-stack engineer, frontend-focused · Web designer', fr: 'Développeur full-stack, orienté frontend · Designer web', ru: 'Full-stack инженер, больше фронтенд · Веб-дизайнер' },
  'footer.kinds1': { en: 'SaaS, ecommerce, booking systems,', fr: 'SaaS, e-commerce, systèmes de réservation,', ru: 'SaaS, интернет-магазины, системы бронирования,' },
  'footer.kinds2': { en: 'CRM systems, landing pages', fr: 'systèmes CRM, landing pages', ru: 'CRM-системы, лендинги' },
  'footer.credit': {
    en: 'Design & build by Anton Shyshenko',
  },

  // page title and description (the tab, search results and link previews)
  'meta.title': { en: 'Anton Shyshenko — Full-Stack Engineer, Frontend-Focused', fr: 'Anton Shyshenko — Développeur full-stack, orienté frontend', ru: 'Anton Shyshenko — full-stack инженер, больше фронтенд' },
  'meta.description': {
    en: 'Full-stack engineer, frontend-focused. I build web products end to end — booking systems, payments, CRM systems — and stay for what happens after launch.',
    fr: 'Développeur full-stack, orienté frontend. Je construis des produits web de bout en bout — réservation, paiements, systèmes CRM — et je reste pour l’après-lancement.',
    ru: 'Full-stack инженер с уклоном во фронтенд. Делаю веб-продукты от начала до конца — бронирование, платежи, CRM-системы — и остаюсь, когда сайт уже запущен.',
  },

  // when something did not load
  'failed.page': { en: 'This page didn’t load.', fr: 'Cette page n’a pas pu se charger.', ru: 'Страница не загрузилась.' },
  'failed.wish': { en: 'The 3D fruit can’t be shown in this browser.', fr: 'Le fruit en 3D ne peut pas s’afficher dans ce navigateur.', ru: 'Этот браузер не смог показать 3D-фрукт.' },
  'failed.retry': { en: 'Try again', fr: 'Réessayer', ru: 'Попробовать ещё раз' },

  // misc
  'loading.slogan': { en: 'Ideas that work.', fr: 'Des idées qui marchent.', ru: 'Идеи, которые работают.' },
  'loading': { en: 'Loading', fr: 'Chargement', ru: 'Загрузка' },
} as const satisfies Record<string, Entry>;

export type UiKey = keyof typeof ui;
