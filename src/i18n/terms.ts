import type { Lang } from '@/i18n';

/** A paragraph, or a list. `{email}` becomes a link. */
type TermsPart = string | string[];
interface Terms {
  title: string;
  updated: string;
  sections: Array<{ title: string; parts: TermsPart[] }>;
}

// What this page says must stay true of the site: the form (Contact.tsx), what is kept in the browser (localStorage), where the site and its
// fonts come from (deploy.yml, index.html). Change them together, and the date with them.
export const terms: Record<Lang, Terms> = {
  en: {
    title: 'Privacy and Terms',
    updated: 'Last updated: 30 December 2026',
    sections: [
      {
        title: 'Who is responsible for your data',
        parts: [
          'This website is run by Anton Shyshenko, a full-stack engineer based in France. For the purposes of the EU General Data Protection Regulation (GDPR), Anton Shyshenko is the data controller for the personal data described on this page. Contact: {email}.',
          'The site is hosted by GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, United States.',
        ],
      },
      {
        title: 'What data I collect and why',
        parts: [
          'Contact form. When you send the form, I receive the name, email address, link and message you enter, and the time it was sent. I use them for one purpose: to answer you and to discuss a possible project.',
          'Legal basis: Article 6(1)(b) GDPR, steps taken at your request before a contract, when you ask about a project. For any other message, Article 6(1)(f) GDPR, my legitimate interest in answering what is sent to me.',
          'You do not have to give this data, but without an email address I cannot reply.',
          'Email. If you write to me directly, I process your address and the content of your message for the same purpose and on the same legal bases.',
          'I do not use your data for marketing, do not sell it and do not make automated decisions about you.',
        ],
      },
      {
        title: 'Who receives your data and for how long',
        parts: [
          'A few services take part in running this site:',
          [
            'Web3Forms turns the contact form into an email and passes it on to me.',
            'Google hosts my mailbox, where the messages arrive. The fonts of this site also come from Google Fonts, so your browser asks Google for them and Google sees your IP address.',
            'GitHub hosts the site and records the IP addresses of visitors for security.',
          ],
          'Some of these companies are in the United States or use servers there, so your data may be processed outside the European Union.',
          'How long I keep it:',
          [
            'Messages that do not lead to a project: up to 12 months after my last reply.',
            'Projects: for the length of the project, and afterwards for as long as the law asks me to keep records.',
          ],
          'You can ask me to delete your data earlier at any time, unless the law obliges me to keep it.',
        ],
      },
      {
        title: 'Your rights',
        parts: [
          'Under the GDPR you have the right to:',
          [
            'see the personal data I hold about you and receive a copy of it',
            'have wrong data corrected',
            'have your data erased',
            'restrict how I use it',
            'receive the data you gave me in a common, machine-readable format',
            'object to processing that is based on my legitimate interest',
          ],
          'To use any of these rights, write to {email}. I will answer within one month. You can also complain to the data protection authority of your country; in France it is the CNIL.',
        ],
      },
      {
        title: 'Cookies and what stays in your browser',
        parts: [
          'This site sets no cookies for advertising or tracking and has no visitor statistics.',
          'It remembers a few choices in your own browser: the language, the fruit that colours the site, and the secret recipes you have found on the Wish page. The projects you can try here may keep their own settings the same way, such as a theme. None of this is sent to me, and you can delete it in the settings of your browser.',
          'Links on this site lead to other services, among them GitHub, LinkedIn, Instagram and the sites of my projects. Their own privacy policies apply there.',
        ],
      },
      {
        title: 'The Ask section and the AI buttons',
        parts: [
          'The AI buttons open the assistant you choose in a new tab and hand it a ready question about me, or the one you have typed. Your question goes straight to that service. I do not see it and do not keep it.',
          'The answers are written by those assistants and not by me. They can be wrong. If something matters to you, ask me directly.',
        ],
      },
      {
        title: 'The projects you can try',
        parts: [
          'The sites shown here are working copies for demonstration. In the theatre project the account, the visitors and the payments are invented: nothing you book there is a real order. Please do not enter real personal or payment data in them.',
          'Some of them load maps and fonts from Google, or pictures and films from the project’s own site. Those servers then see your IP address, as on any other site.',
        ],
      },
      {
        title: 'Content and copyright',
        parts: [
          'Unless stated otherwise, the design, texts, photographs, films and code of this site belong to me. You may quote short parts of them with a link to the site. Copying the site as a whole needs my written permission.',
          'The projects shown here, their names and logos belong to their owners. Some of the 3D models on the Wish page are used under the CC BY 4.0 licence.',
        ],
      },
      {
        title: 'Use of the site',
        parts: [
          'The site is provided as it is, to show my work. I try to keep it correct and available, but I cannot promise that it is always complete, up to date or free of interruptions. Nothing on it is a binding offer: the price and terms of a project are agreed separately, in writing.',
          'Nothing on this page limits the rights that the law gives you.',
        ],
      },
      { title: 'Changes', parts: ['I may update this page. The date at the top shows the latest version.'] },
      { title: 'Contact', parts: ['Questions about your data or about these terms: Anton Shyshenko, {email}.'] },
    ],
  },
  fr: {
    title: 'Confidentialité et conditions',
    updated: 'Dernière mise à jour : 30 décembre 2026',
    sections: [
      {
        title: 'Qui est responsable de vos données',
        parts: [
          'Ce site est édité par Anton Shyshenko, développeur full-stack installé en France. Au sens du Règlement général sur la protection des données (RGPD), Anton Shyshenko est le responsable du traitement des données personnelles décrites sur cette page. Contact : {email}.',
          'Le site est hébergé par GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.',
        ],
      },
      {
        title: 'Quelles données je recueille et pourquoi',
        parts: [
          'Formulaire de contact. Quand vous envoyez le formulaire, je reçois le nom, l’adresse e-mail, le lien et le message que vous saisissez, ainsi que l’heure d’envoi. Je m’en sers dans un seul but : vous répondre et discuter d’un éventuel projet.',
          'Base légale : article 6(1)(b) du RGPD, mesures précontractuelles prises à votre demande, si vous m’écrivez au sujet d’un projet. Pour tout autre message, article 6(1)(f) du RGPD, mon intérêt légitime à répondre à ce que l’on m’envoie.',
          'Rien ne vous oblige à fournir ces données, mais sans adresse e-mail je ne peux pas répondre.',
          'E-mail. Si vous m’écrivez directement, je traite votre adresse et le contenu de votre message dans le même but et sur les mêmes bases légales.',
          'Je n’utilise pas vos données à des fins publicitaires, je ne les vends pas et je ne prends aucune décision automatisée à votre sujet.',
        ],
      },
      {
        title: 'Qui reçoit vos données et pour combien de temps',
        parts: [
          'Quelques services participent au fonctionnement de ce site :',
          [
            'Web3Forms transforme le formulaire en e-mail et me le transmet.',
            'Google héberge ma messagerie, où arrivent les messages. Les polices du site viennent aussi de Google Fonts : votre navigateur les demande à Google, qui voit votre adresse IP.',
            'GitHub héberge le site et enregistre les adresses IP des visiteurs pour des raisons de sécurité.',
          ],
          'Certaines de ces entreprises sont établies aux États-Unis ou y ont des serveurs : vos données peuvent donc être traitées hors de l’Union européenne.',
          'Durée de conservation :',
          [
            'Messages qui n’aboutissent pas à un projet : jusqu’à 12 mois après ma dernière réponse.',
            'Projets : pendant la durée du projet, puis aussi longtemps que la loi m’impose de garder des documents.',
          ],
          'Vous pouvez me demander à tout moment d’effacer vos données plus tôt, sauf si la loi m’oblige à les garder.',
        ],
      },
      {
        title: 'Vos droits',
        parts: [
          'Le RGPD vous donne le droit :',
          [
            'de consulter les données personnelles que je détiens sur vous et d’en recevoir une copie',
            'de faire corriger des données inexactes',
            'de faire effacer vos données',
            'de limiter l’usage que j’en fais',
            'de recevoir les données que vous m’avez fournies dans un format courant et lisible par une machine',
            'de vous opposer à un traitement fondé sur mon intérêt légitime',
          ],
          'Pour exercer l’un de ces droits, écrivez à {email}. Je réponds sous un mois. Vous pouvez aussi adresser une réclamation à l’autorité de protection des données de votre pays ; en France, c’est la CNIL.',
        ],
      },
      {
        title: 'Cookies et ce qui reste dans votre navigateur',
        parts: [
          'Ce site ne dépose aucun cookie publicitaire ou de suivi et n’a pas de statistiques de visite.',
          'Il retient quelques choix dans votre propre navigateur : la langue, le fruit qui donne sa couleur au site et les recettes secrètes trouvées sur la page Wish. Les projets à essayer ici peuvent garder leurs réglages de la même façon, par exemple un thème. Rien de tout cela ne m’est envoyé, et vous pouvez l’effacer dans les réglages de votre navigateur.',
          'Des liens mènent vers d’autres services, dont GitHub, LinkedIn, Instagram et les sites de mes projets. Leurs propres règles de confidentialité s’y appliquent.',
        ],
      },
      {
        title: 'La section « Demandez » et les boutons IA',
        parts: [
          'Les boutons IA ouvrent l’assistant de votre choix dans un nouvel onglet et lui transmettent une question toute prête sur moi, ou celle que vous avez saisie. Votre question va directement à ce service. Je ne la vois pas et ne la conserve pas.',
          'Les réponses sont rédigées par ces assistants et non par moi. Elles peuvent être fausses. Si un point compte pour vous, demandez-le-moi directement.',
        ],
      },
      {
        title: 'Les projets à essayer',
        parts: [
          'Les sites présentés ici sont des copies de démonstration. Dans le projet du théâtre, le compte, les visiteurs et les paiements sont inventés : rien de ce que vous y réservez n’est une vraie commande. Merci de ne pas y saisir de vraies données personnelles ou de paiement.',
          'Certains chargent des cartes et des polices de Google, ou des images et des films depuis le site du projet. Ces serveurs voient alors votre adresse IP, comme sur tout autre site.',
        ],
      },
      {
        title: 'Contenu et droits d’auteur',
        parts: [
          'Sauf mention contraire, le design, les textes, les photographies, les films et le code de ce site m’appartiennent. Vous pouvez en citer de courts extraits avec un lien vers le site. Copier le site dans son ensemble demande mon autorisation écrite.',
          'Les projets présentés, leurs noms et leurs logos appartiennent à leurs propriétaires. Certains modèles 3D de la page Wish sont utilisés sous licence CC BY 4.0.',
        ],
      },
      {
        title: 'Utilisation du site',
        parts: [
          'Le site est fourni tel quel, pour présenter mon travail. Je m’efforce de le garder exact et accessible, sans pouvoir promettre qu’il soit toujours complet, à jour ou sans interruption. Rien ici ne constitue une offre ferme : le prix et les conditions d’un projet se fixent à part, par écrit.',
          'Rien sur cette page ne limite les droits que la loi vous accorde.',
        ],
      },
      { title: 'Modifications', parts: ['Je peux mettre cette page à jour. La date en haut indique la dernière version.'] },
      { title: 'Contact', parts: ['Questions sur vos données ou sur ces conditions : Anton Shyshenko, {email}.'] },
    ],
  },
  ru: {
    title: 'Конфиденциальность и условия',
    updated: 'Обновлено 30 декабря 2026 года',
    sections: [
      {
        title: 'Кто отвечает за ваши данные',
        parts: [
          'Меня зовут Антон Шышенко, я full-stack инженер, живу во Франции и веду этот сайт. По Общему регламенту ЕС о защите данных (GDPR) я отвечаю за персональные данные, о которых говорится на этой странице. Связаться со мной: {email}.',
          'Сайт размещён у GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, США.',
        ],
      },
      {
        title: 'Какие данные я получаю и зачем',
        parts: [
          'Форма связи. Когда вы отправляете форму, я получаю имя, почту, ссылку и сообщение, которые вы ввели, и время отправки. Они нужны только для одного: ответить вам и обсудить возможный проект.',
          'Правовое основание: статья 6(1)(b) GDPR, действия по вашей просьбе до заключения договора, если вы пишете о проекте. Для остальных сообщений статья 6(1)(f) GDPR, мой законный интерес отвечать на то, что мне присылают.',
          'Вы не обязаны оставлять эти данные, но без почты я не смогу ответить.',
          'Почта. Если вы пишете мне напрямую, я обрабатываю ваш адрес и текст письма с той же целью и на тех же основаниях.',
          'Я не использую ваши данные для рекламы, не продаю их и не принимаю о вас автоматических решений.',
        ],
      },
      {
        title: 'Кто получает данные и сколько они хранятся',
        parts: [
          'В работе сайта участвуют несколько сервисов:',
          [
            'Web3Forms превращает форму в письмо и пересылает его мне.',
            'У Google находится моя почта, куда приходят сообщения. Шрифты сайта тоже загружаются с Google Fonts, поэтому Google видит ваш IP-адрес.',
            'На GitHub размещён сайт, и GitHub записывает IP-адреса посетителей для безопасности.',
          ],
          'Часть этих компаний находится в США или держит там серверы, поэтому данные могут обрабатываться за пределами Евросоюза.',
          'Сколько я храню данные:',
          [
            'Сообщения, которые не привели к проекту: до 12 месяцев после моего последнего ответа.',
            'Проекты: пока идёт проект, а затем столько, сколько закон требует хранить документы.',
          ],
          'Вы в любой момент можете попросить удалить данные раньше, если закон не обязывает меня их хранить.',
        ],
      },
      {
        title: 'Ваши права',
        parts: [
          'По GDPR вы можете:',
          [
            'узнать, какие ваши данные у меня есть, и получить их копию',
            'исправить неверные данные',
            'удалить свои данные',
            'ограничить их использование',
            'получить данные, которые вы мне передали, в распространённом машиночитаемом формате',
            'возразить против обработки, основанной на моём законном интересе',
          ],
          'Чтобы воспользоваться любым из этих прав, напишите на {email}. Я отвечу в течение месяца. Вы также можете подать жалобу в орган по защите данных своей страны, во Франции это CNIL.',
        ],
      },
      {
        title: 'Cookies и что остаётся в вашем браузере',
        parts: [
          'Сайт не ставит cookies для рекламы и слежения и не ведёт статистику посещений.',
          'В вашем браузере запоминается несколько вещей: язык, фрукт, который задаёт цвет сайта, и секретные рецепты, найденные на странице Wish. Проекты, которые можно открыть здесь, тоже могут сохранять свои настройки, например тему. Мне всё это не отправляется, и вы можете удалить это в настройках браузера.',
          'Ссылки ведут на другие сервисы, среди них GitHub, LinkedIn, Instagram и сайты моих проектов. Там действуют их собственные правила.',
        ],
      },
      {
        title: 'Блок «Спросите свой ИИ» и кнопки ассистентов',
        parts: [
          'Кнопки открывают выбранного ассистента в новой вкладке и передают ему готовый вопрос обо мне или тот, который вы ввели. Вопрос уходит прямо в этот сервис. Я его не вижу и не храню.',
          'Ответы пишут сами ассистенты, а не я. В них бывают ошибки. Если вам что-то важно, спросите меня напрямую.',
        ],
      },
      {
        title: 'Проекты, которые можно попробовать',
        parts: [
          'Сайты здесь открываются как рабочие копии для показа. В проекте театра аккаунт, зрители и оплата выдуманы: ничего из того, что вы там забронируете, не станет настоящим заказом. Пожалуйста, не вводите в них настоящие личные и платёжные данные.',
          'Некоторые из них загружают карты и шрифты Google или картинки и видео с сайта самого проекта. Эти серверы видят ваш IP-адрес, как и на любом другом сайте.',
        ],
      },
      {
        title: 'Материалы и авторские права',
        parts: [
          'Если не указано другое, дизайн, тексты, фотографии, видео и код этого сайта принадлежат мне. Короткие фрагменты можно цитировать со ссылкой на сайт. Копировать сайт целиком можно только с моего письменного разрешения.',
          'Показанные здесь проекты, их названия и логотипы принадлежат их владельцам. Часть 3D-моделей на странице Wish используется по лицензии CC BY 4.0.',
        ],
      },
      {
        title: 'Пользование сайтом',
        parts: [
          'Сайт предоставлен как есть, чтобы показать мою работу. Я стараюсь, чтобы он был точным и доступным, но не могу обещать, что он всегда полон, свеж и работает без перерывов. Ничто здесь не является обязывающим предложением: цена и условия проекта согласуются отдельно, письменно.',
          'Ничто на этой странице не ограничивает права, которые даёт вам закон.',
        ],
      },
      { title: 'Изменения', parts: ['Я могу обновлять эту страницу. Дата вверху показывает последнюю версию.'] },
      { title: 'Связь', parts: ['Вопросы о ваших данных или об этих условиях: Антон Шышенко, {email}.'] },
    ],
  },
};
