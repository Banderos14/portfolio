// The wish of the day in French and Russian. Same shape as the English one in wish/wishText.ts: every sticker brings an idea with six
// ways to say it for "now" and six for "later", so the same stickers and the same five-day period pick the same line in every language.
// The phrases are written as a friendly "you" command (tu / ты), so they fit every template without any grammar to adjust.

export interface WishIdea {
  now: string[];
  later: string[];
}

export interface WishLang {
  ideas: Record<string, WishIdea>;
  fallback: WishIdea;
  templates: Array<(a: string, b: string) => string>;
  single: Array<(a: string) => string>;
}

export const wishFr: WishLang = {
  ideas: {
    base: {
      now: ['tiens-toi sur ta propre base', 'trouve tes appuis avant d’avancer', 'garde une chose stable, quoi qu’il arrive', 'plante tes pieds et regarde autour de toi', 'sois la partie calme de la pièce', 'appuie-toi sur ce qui est déjà solide'],
      later: ['garde ton calme comme une compétence', 'laisse la précipitation passer sans toi', 'tiens bon sans te battre', 'expire avant de répondre', 'reste d’aplomb quand les autres penchent', 'n’avance que quand tu es prêt'],
    },
    cocoa: {
      now: ['prépare quelque chose de chaud et reste avec', 'offre-toi dix minutes lentes', 'verse-toi une boisson chaude et ne fais rien d’autre', 'laisse la journée être douce pendant une heure', 'sois ton propre coin douillet', 'choisis l’option confortable, exprès'],
      later: ['emmitoufle-toi et savoure le calme', 'laisse durer ce qui est chaud', 'laisse le bruit dehors', 'garde un peu de chaleur pour plus tard', 'sirote, sans te presser', 'savoure la pause, tu l’as méritée'],
    },
    honey: {
      now: ['demande ce que vaut ton travail', 'dis ton prix à voix haute', 'dis merci et assume le chiffre', 'valorise tes heures comme le ferait quelqu’un d’autre', 'augmente un devis, juste un peu', 'arrête de donner les belles choses pour rien'],
      later: ['fais payer un peu les belles choses', 'sois généreux là où ça compte', 'prends le juste accord, pas le rapide', 'garde un peu pour toi', 'échange équitablement et dors bien', 'fais en sorte que ton meilleur travail vaille l’attente'],
    },
    rich: {
      now: ['vise un peu plus haut qu’hier', 'demande la plus grande chose', 'prévois la prochaine étape, pas seulement aujourd’hui', 'investis une heure en toi', 'relève la barre d’un cran', 'rêve en chiffres qui te plaisent'],
      later: ['essaie, et reste bienveillant en essayant', 'profite de la montée autant que de la vue', 'partage un peu de ta chance', 'garde les pieds sur terre', 'compte aussi ce que tu as déjà', 'sois riche de temps d’abord'],
    },
    easy: {
      now: ['fais-le simplement, exprès', 'choisis la version simple', 'oublie l’astuce intelligente', 'accepte un premier jet brouillon', 'fais que ça marche avant de le faire joli', 'choisis l’ennuyeux et finis tôt'],
      later: ['crois que parler franchement suffit', 'reste simple et clair', 'garde la voie difficile pour un autre jour', 'savoure le temps gagné', 'dis-le avec moins de mots', 'laisse le simple être la version finale'],
    },
    shame: {
      now: ['dis non à ce qui te paraît faux', 'fais confiance à la petite alarme dans ton ventre', 'refuse le raccourci qui te dérange', 'dis tout haut ce que tout le monde passe sous silence', 'protège tes standards, avec bienveillance', 'refuse poliment une mauvaise idée'],
      later: ['défends les petits détails', 'sois fier du travail soigné', 'fais que ton nom veuille dire quelque chose', 'répare ce dont personne n’a parlé', 'tiens la ligne, doucement', 'garde ce dont tu es fier'],
    },
    machine: {
      now: ['montre ton travail à quelqu’un d’autre', 'laisse un ami essayer ton projet', 'envoie la démo avant de te sentir prêt', 'demande un avis honnête', 'mets-le en ligne, même petit', 'laisse ton projet rencontrer un inconnu'],
      later: ['laisse-le tourner sur une machine qui n’est pas la tienne', 'laisse-le vivre sans toi une journée', 'regarde-le fonctionner sans rien dire', 'fais-lui confiance face à un vrai utilisateur', 'laisse-le tourner et va dehors', 'laisse la machine faire la partie ennuyeuse'],
    },
    friday: {
      now: ['laisse le truc risqué à lundi', 'ne touche pas à ce qui marche', 'garde le gros changement pour un jour calme', 'ferme le ticket risqué', 'laisse le week-end commencer à l’heure', 'choisis la mise en production sans risque'],
      later: ['ferme l’ordinateur avant que le week-end commence', 'rentre quand c’est l’heure', 'repose-toi comme si une mise en production en dépendait', 'oublie l’astreinte pendant deux jours', 'laisse ça être assez bien jusqu’à lundi', 'savoure une boîte de réception calme'],
    },
    shipit: {
      now: ['livre la petite chose', 'publie la partie terminée', 'arrête de peaufiner et partage', 'envoie-le avant le déjeuner', 'sors la première version moche', 'laisse ton travail quitter la maison'],
      later: ['appuie sur le bouton que tu fixes depuis longtemps', 'apprends de ce qui revient', 'fête ça une minute, puis continue', 'continue de livrer, un pas à la fois', 'laisse-le être vu', 'livre-le encore, un peu mieux'],
    },
    notfound: {
      now: ['cherche ce que tu croyais perdu', 'vérifie l’endroit où tu as déjà regardé', 'pardonne-toi d’avoir perdu une chose', 'refais tes pas lentement', 'demande la pièce manquante', 'accepte que certains liens soient cassés'],
      later: ['fais la paix avec une pièce manquante', 'construis autour du vide, pas dedans', 'laisse ce qui est perdu te retrouver', 'redirige ton énergie vers ce qui existe', 'laisse un message poli pour plus tard', 'trouve mieux en chemin'],
    },
    bug: {
      now: ['appelle ce bug une fonctionnalité et note-le', 'titille le truc bizarre pendant dix minutes', 'pardonne une petite erreur', 'ris de l’erreur étrange', 'trouve la racine, pas le symptôme', 'note le comportement bizarre et passe à autre chose'],
      later: ['trouve le bug que tu évites', 'corrige celui qui t’agace le plus', 'remercie le bug de t’avoir appris quelque chose', 'laisse les tests un peu plus verts', 'laisse les petits bugs rester petits', 'dors sur le difficile'],
    },
    coffee: {
      now: ['bois quelque chose de chaud lentement', 'fais du premier café un moment calme', 'goûte ta boisson pour une fois', 'assieds-toi pour la pause', 'donne à tes mains quelque chose de chaud', 'éloigne-toi de l’écran avec une tasse'],
      later: ['prends une vraie pause, pas un défilement', 'regarde par une fenêtre une minute', 'finis ta tasse avant de répondre', 'laisse la pause être une pause', 'reviens avec un regard neuf', 'fais le tour du pâté de maisons'],
    },
    tabs: {
      now: ['ferme quarante-six onglets et garde celui qui compte', 'garde seulement l’onglet dont tu as besoin', 'mets le reste en favoris et respire', 'libère l’écran, libère la tête', 'ferme ce que tu ne liras jamais', 'donne toute la fenêtre à une seule tâche'],
      later: ['finis une chose avant d’ouvrir la suivante', 'ouvre moins de portes et passes-en une', 'laisse une chose être terminée aujourd’hui', 'donne à la prochaine tâche un départ propre', 'reste avec une idée jusqu’au bout', 'garde ton attention au même endroit'],
    },
    undo: {
      now: ['annule un souci', 'reprends un mot trop dur', 'appuie sur annuler sur une pensée lourde', 'pardonne hier, c’est fini', 'reviens à la bonne partie', 'laisse partir un vieux plan'],
      later: ['permets-toi de reprendre une chose', 'recommence la page, plus léger', 'refais quelque chose que tu aimes', 'accepte que rien n’est définitif', 'enregistre une nouvelle version de toi', 'réessaie avec des mains plus douces'],
    },
  },
  fallback: { now: ['fais une petite chose gentille'], later: ['laisse que ça suffise'] },
  templates: [
    (a, b) => `Aujourd’hui : ${a}. Ensuite, ${b}.`,
    (a, b) => `D’abord, ${a}, puis ${b}.`,
    (a, b) => `Que ça compte : ${a}. Après, ${b}.`,
    (a, b) => `Commence par ça : ${a}. Finis par ça : ${b}.`,
  ],
  single: [(a) => `Aujourd’hui : ${a}. Juste ça.`, (a) => `Juste pour aujourd’hui : ${a}.`],
};

export const wishRu: WishLang = {
  ideas: {
    base: {
      now: ['встань на собственную опору', 'найди точку опоры, прежде чем двигаться', 'оставь одно устойчивым, что бы ни шаталось', 'поставь ноги твёрдо и оглядись', 'будь спокойной частью комнаты', 'обопрись на то, что уже надёжно'],
      later: ['храни спокойствие как навык', 'пусть суета пройдёт мимо', 'стой на своём без драки', 'выдохни, прежде чем ответить', 'сохраняй равновесие, когда другие качаются', 'двигайся только тогда, когда решишь, что пора'],
    },
    cocoa: {
      now: ['приготовь что-нибудь тёплое и посиди с этим', 'подари себе десять медленных минут', 'налей тёплую чашку и больше ничего не делай', 'пусть день будет мягким хотя бы час', 'будь собственным уютным уголком', 'выбери удобный вариант, нарочно'],
      later: ['укутайся и наслаждайся тишиной', 'пусть тёплое длится', 'оставь шум за дверью', 'сбереги немного тепла на потом', 'пей маленькими глотками, не спеша', 'наслаждайся паузой, она заслужена'],
    },
    honey: {
      now: ['попроси столько, сколько стоит твоя работа', 'назови свою цену вслух', 'скажи спасибо и уверенно назови цифру', 'цени свои часы так, как оценил бы кто-то другой', 'подними одну цену, совсем чуть-чуть', 'перестань раздавать сладкое даром'],
      later: ['пусть приятные вещи чего-то стоят', 'проявляй щедрость там, где это важно', 'выбери честную сделку, а не быструю', 'оставь немного себе', 'торгуй честно и спи спокойно', 'сделай так, чтобы твоя лучшая работа стоила ожидания'],
    },
    rich: {
      now: ['целься чуть выше, чем вчера', 'проси о большем', 'планируй следующий шаг, а не только сегодняшний', 'вложи час в себя', 'подними планку на одну ступеньку', 'мечтай в цифрах, которые тебе нравятся'],
      later: ['пробуй и не теряй доброты, пока пробуешь', 'наслаждайся подъёмом так же, как видом', 'поделись частью своей удачи', 'держись за землю', 'считай и то, что у тебя уже есть', 'будь богат сначала временем'],
    },
    easy: {
      now: ['сделай это по-простому, нарочно', 'выбери простой вариант', 'пропусти хитрый приём', 'пусть первый черновик будет сырым', 'сделай, чтобы работало, а потом красиво', 'выбери скучное и закончи раньше'],
      later: ['поверь, что честного разговора достаточно', 'пиши просто и ясно', 'оставь трудный путь на другой день', 'наслаждайся сэкономленным временем', 'скажи это меньшим числом слов', 'пусть простое и будет готовым'],
    },
    shame: {
      now: ['скажи нет тому, что кажется неправильным', 'доверься маленькому зуду внутри', 'откажись от короткого пути, который тебя смущает', 'скажи вслух о том, что все обходят', 'береги свои стандарты, по-доброму', 'вежливо откажись от одной плохой идеи'],
      later: ['постой за мелкие детали', 'гордись аккуратной работой', 'пусть твоё имя что-то значит', 'почини то, о чём никто не просил', 'держи линию, мягко', 'сохрани то, чем гордишься'],
    },
    machine: {
      now: ['покажи свою работу кому-то ещё', 'дай другу попробовать твою вещь', 'отправь демо, пока оно не кажется готовым', 'попроси один честный отзыв', 'выложи в сеть, пусть даже маленькое', 'пусть твой проект встретится с незнакомцем'],
      later: ['пусть оно работает на чужой машине', 'пусть оно поживёт без тебя один день', 'смотри, как оно работает, и молчи', 'поверь, что оно переживёт настоящего пользователя', 'оставь его работать и выйди на улицу', 'пусть машина сделает скучную часть'],
    },
    friday: {
      now: ['оставь рискованное на понедельник', 'не трогай то, что работает', 'прибереги большое изменение для спокойного дня', 'закрой рискованный тикет', 'пусть выходные начнутся вовремя', 'выбери безопасный релиз'],
      later: ['закрой ноутбук до начала выходных', 'иди домой, когда время', 'отдыхай так, будто от этого зависит релиз', 'забудь про дежурство на два дня', 'пусть будет достаточно хорошо до понедельника', 'наслаждайся тихим почтовым ящиком'],
    },
    shipit: {
      now: ['выпусти маленькую вещь', 'нажми «опубликовать» на готовой части', 'хватит полировать, покажи', 'отправь до обеда', 'выпусти некрасивую первую версию', 'пусть работа выйдет из дома'],
      later: ['нажми кнопку, на которую ты так долго смотришь', 'учись на том, что вернётся', 'отпразднуй одну минуту и продолжай', 'продолжай выпускать, шаг за шагом', 'пусть это увидят', 'выпусти ещё раз, чуть лучше'],
    },
    notfound: {
      now: ['поищи то, что считал потерянным', 'проверь место, где уже смотрел', 'прости себя за одну потерю', 'медленно пройди свои шаги заново', 'попроси недостающий кусок', 'прими, что некоторые ссылки сломаны'],
      later: ['смирись с одним недостающим куском', 'строй вокруг пробела, а не внутри него', 'пусть потерянное найдёт тебя само', 'направь силы на то, что есть', 'оставь вежливое сообщение на потом', 'найди что-то лучшее по дороге'],
    },
    bug: {
      now: ['назови этот баг фичей и запиши', 'потыкай странное десять минут', 'прости одну маленькую ошибку', 'посмейся над странной ошибкой', 'найди причину, а не симптом', 'отметь странное поведение и иди дальше'],
      later: ['найди баг, которого ты избегаешь', 'исправь тот, что раздражает больше всего', 'поблагодари баг за урок', 'оставь тесты чуть зеленее', 'пусть маленькие баги останутся маленькими', 'переспи с трудным'],
    },
    coffee: {
      now: ['пей что-нибудь тёплое не торопясь', 'сделай первую чашку тихой', 'почувствуй вкус напитка хотя бы раз', 'сядь на перерыв', 'дай рукам что-то тёплое', 'отойди от экрана с чашкой'],
      later: ['сделай настоящий перерыв, а не прокрутку ленты', 'посмотри в окно минуту', 'допей чашку, прежде чем отвечать', 'пусть перерыв будет перерывом', 'вернись со свежим взглядом', 'обойди квартал разок'],
    },
    tabs: {
      now: ['закрой сорок шесть вкладок и оставь ту, что важна', 'оставь только нужную вкладку', 'закладки на остальное, и выдохни', 'очисти экран, очисти голову', 'закрой то, что никогда не прочтёшь', 'отдай одной задаче всё окно'],
      later: ['закончи одно, прежде чем открывать следующее', 'открывай меньше дверей и проходи в одну', 'пусть одно дело будет готово сегодня', 'дай следующей задаче чистый старт', 'оставайся с одной идеей, пока она не кончится', 'держи внимание в одном месте'],
    },
    undo: {
      now: ['отмени одну тревогу', 'возьми назад резкое слово', 'нажми «отменить» на тяжёлой мысли', 'прости вчерашний день, он прошёл', 'перемотай к хорошему моменту', 'отпусти старый план'],
      later: ['позволь себе взять одну вещь назад', 'начни страницу заново, легче', 'переделай то, что любишь', 'прими, что ничто не окончательно', 'сохрани новую версию себя', 'попробуй снова мягкими руками'],
    },
  },
  fallback: { now: ['сделай одну маленькую добрую вещь'], later: ['пусть этого будет достаточно'] },
  templates: [
    (a, b) => `Сегодня: ${a}. Потом ${b}.`,
    (a, b) => `Сначала ${a}, а потом ${b}.`,
    (a, b) => `Пусть это будет не зря: ${a}. После этого ${b}.`,
    (a, b) => `Начни с этого: ${a}. Закончи этим: ${b}.`,
  ],
  single: [(a) => `Сегодня: ${a}. Только это.`, (a) => `Только на сегодня: ${a}.`],
};
