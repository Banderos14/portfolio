// Extra detail for the work page, carried over from the earlier portfolio (banderos14.github.io): its texts, feature lists and galleries.

export interface Shot {
  src: string;
  caption: string;
}

export interface Details {
  role: string;
  /** Why it was made, how it is built and why so, what came of it. Each line of the text is a paragraph. Taken from the projects' own repositories. */
  why: string;
  built: string;
  result?: string;
  stack: Array<[tool: string, job: string]>;
  /** What it can do: a name, or a name with a line about it. */
  features?: Array<string | [name: string, line: string]>;
  how?: string[];
  audience?: string;
  /** Its main screens, beside the film about it. */
  gallery?: Shot[];
}

export const details: Record<string, Details> = {
  tete_a_tete: {
    role: 'Design & development',
    why: 'People heard about the plays mostly through social media. There was no single place to see the programme, read about a production and buy a ticket on the spot.\nThe project began as a simple showcase: the programme, the repertoire, the company. Over time it grew into the platform that carries all the work with the audience, from the first booking to the door of the hall.',
    built: 'The site takes the visitor all the way without extra steps: choose a play, book seats, pay and receive a ticket. You can pay online or at the theatre. The ticket arrives by email and appears in the personal account.\nThe interface takes its character from the theatre: a dark stage, red light, a curtain that opens. The whole palette rests on three colours: black, red and white. There is no ready-made component library here, every element was drawn for this site.\nEverything works in Russian and in French, and the theatre’s team handles bookings, check-in and newsletters on its own.',
    result: 'Between mid-August and December 2026 ticket sales grew 2.5 times. Most booking and payment moved online, while paying at the theatre is still possible. Within six months the site had paid back the cost of the productions and began to bring the theatre a profit.\nThe work did not stop there: the audience keeps growing, newsletters bring people back to the hall, the theatre is preparing new plays, and I continue to develop the platform.',
    features: [
      ['Programme and repertoire', 'Dates, descriptions and photographs. A past performance leaves the programme by itself.'],
      ['Booking', 'Different ticket prices for one play and an exact count of the seats left.'],
      ['Online payment', 'The visitor pays by card and the booking updates automatically.'],
      ['QR tickets', 'The same ticket in the email, in the account and as a PDF.'],
      ['Check-in at the door', 'The visitor shows the QR code from the email or the account. A member of the team scans it and sees the whole booking at once: the play, the number of tickets, the payment and who is already in.'],
      ['Personal account', 'Tickets and past visits. Sign-in by email or with Google.'],
      ['CRM system', 'The theatre’s main working tool. Bookings, payments, attendance and visitors in one place, with a summary for every play. Announcements and newsletters are sent from here too.'],
      ['Loyalty system', 'After four plays, one ticket comes at half price.'],
      ['For everyone', 'Russian and French, a light and a dark theme, and a high-contrast mode for those who see poorly.'],
      ['Security', 'Every visitor sees only their own tickets and data. Everything important is checked on the server, and card numbers never reach the site at all.'],
    ],
    stack: [
      ['React + TypeScript', 'The site, the personal account and the CRM system. Strict types catch mistakes before launch and tie the interface to the server.'],
      ['Firebase', 'Authentication, visitor accounts and the database of bookings. Strict access rules protect the data: nobody can open someone else’s booking or create one behind the server’s back.'],
      ['Vercel Functions', 'The server side: counts prices and seats, checks tickets and the team’s access rights.'],
      ['Stripe', 'Takes cards on its own secure page and tells the server when a payment has gone through.'],
      ['Resend', 'Delivers the QR tickets and the theatre’s newsletters.'],
      ['SCSS Modules', 'A style system of its own: light and dark themes, adapted to phone, tablet and desktop.'],
    ],
    gallery: [
      { src: '/img/pages/tete/ticket.webp', caption: 'QR ticket' },
      { src: '/img/pages/tete/show.webp', caption: 'A play and its details' },
      { src: '/img/pages/tete/playbill.webp', caption: 'Upcoming plays' },
      { src: '/img/pages/tete/checkin.webp', caption: 'Ticket check at the door' },
      { src: '/img/pages/tete/loyalty.webp', caption: 'Personal account and loyalty' },
      { src: '/img/pages/tete/admin.webp', caption: 'CRM system: plays, bookings, visitors' },
      { src: '/img/pages/tete/light.webp', caption: 'The light theme' },
    ],
  },
  bearlycopy: {
    role: 'Design & development',
    why: 'When you plan in one AI and build in another, long answers have to be carried over by hand. The formatting breaks, conversations get mixed up, and “all tests pass” has to be taken on trust.\nBearlyCopy carries the answer over intact and shows what in it has really been confirmed.',
    built: 'The app receives the answer through the agents’ official hooks. It does not read the screen, does not call an AI and does not spend tokens.\nIn Copy with Context every statement carries a label: reported by the agent, or confirmed on the Mac itself. Before anything is copied, the text is checked for passwords and keys.\nEverything stays on the computer: no account, no network, no tracking. More than 500 automated tests keep it dependable.',
    audience: 'For people who run one project with two AIs: they plan in one, build in the other and move answers between them.\nIt needs macOS 14 or later and a Mac with Apple Silicon. The app can be downloaded from GitHub.',
    how: ['Work in your AI agent as usual.', 'Hover over the notch: the last answer is already saved.', 'Press Copy Answer or Copy with Context and paste it wherever you need.'],
    features: [
      ['An exact copy', 'The answer is saved in full, formatting included.'],
      ['Copy with Context', 'The answer, the request, the project and the files in one action.'],
      ['Files and screenshots', 'What the agent produced is attached to its answer. Screenshots of your own join it in one press.'],
      ['Claude Code and Codex', 'Answers from both agents in one place.'],
      ['Secret check', 'Warns you if a password or a key is left in the text.'],
      ['Answer history', 'Search through past answers from all your projects.'],
    ],
    stack: [
      ['Swift + SwiftUI', 'The app itself: windows, history and settings. Native Mac code runs fast and puts almost no load on the system.'],
      ['AppKit', 'The panel at the notch: its position, its response to the pointer and work with an external monitor.'],
      ['Python', 'Receives the answer from the agent and stores it safely. Standard library only, no outside packages.'],
    ],
    gallery: [
      { src: '/img/pages/bearlycopy/context.webp', caption: 'Copy with Context: the answer, its request and the files' },
      { src: '/img/pages/bearlycopy/clipboard.webp', caption: 'Three screenshots from the clipboard, about to join the answer' },
      { src: '/img/pages/bearlycopy/settings.webp', caption: 'Settings: what is kept, and what stays on the Mac' },
    ],
  },
  soloway: {
    role: 'Development',
    why: 'The studio offers a great deal, and both adults and children can sign up. A newcomer needs to see quickly what suits them, who teaches, where it is and how to join. The site answers these questions in order and leads to a short form.\nPeople who come to the studio speak different languages, so the site is multilingual.',
    built: 'A request from the form on the site is saved in a database and goes straight to the team in Telegram. It can be marked as handled right in the chat, and the full list is open to the team in a section of its own.\nThe design grew entirely out of the studio’s logo. Its olive letters, expressive orange “O” and fine arc set the colours, the lines and the character of every page. The leading role goes to real photographs and videos from the classes.\nBoth of the studio’s sites are built in one project and kept in one style, so the second picks up where the first leaves off.',
    result: 'The first site is already published and takes requests. The second, commercial one will add class booking, personal accounts and payment.',
    features: [
      ['Disciplines', 'From singing and dance to drums, yoga and classes for the little ones.'],
      ['Studio life', 'Photographs and videos from the classes, filtered by discipline.'],
      ['Events', 'Birthdays, workshops, talks and evenings: what is included and for whom.'],
      ['The team', 'The founders and the teachers, each with their own discipline.'],
      ['The space', 'Two rooms to rent for a rehearsal or a celebration.'],
      ['Sign-up', 'A short form: the discipline, a convenient time and how to reach you.'],
    ],
    stack: [
      ['Next.js + TypeScript', 'Pages are built on the server, so they open quickly and search engines read them well in every language.'],
      ['Supabase', 'The database of requests and the sign-in for the studio’s team.'],
      ['Telegram Bot', 'Brings each new request to the team chat and lets them mark it as handled on the spot.'],
      ['SCSS Modules', 'The studio’s colours, type and spacing are set once and hold on every page.'],
      ['Motion', 'Light animation that makes the pages feel smoother.'],
    ],
    gallery: [
      { src: '/img/pages/soloway/disciplines.webp', caption: 'Disciplines' },
      { src: '/img/pages/soloway/life.webp', caption: 'Studio life' },
      { src: '/img/pages/soloway/team.webp', caption: 'The team' },
      { src: '/img/pages/soloway/parties.webp', caption: 'Celebrations' },
    ],
  },
  mibike: {
    role: 'Development',
    why: 'This is a Mate Academy study project where precision came first. The task was to carry someone else’s design into code by hand and keep its rhythm, air and proportions at any screen width.\nI wrote the whole layout myself, with no site builders and no ready-made blocks.',
    built: 'There is no framework, and that is deliberate: for a single page it would be dead weight. Each section has its own style file, while colours, type and shadows live in shared variables, so one edit changes the whole page.\nThe small touches give it character: a custom cursor, photographs that move slightly closer on hover, and a menu that glides in over the full screen.',
    features: [
      ['First screen', 'A bike across the full width and a short call: “Take the Streets”.'],
      ['Model comparison', 'Three bikes side by side, each with a description and a price.'],
      ['The details', 'Automatic unlocking, range, lights and brakes, each with a photograph.'],
      ['Menu', 'Opens over the full screen and holds the page still behind it.'],
      ['Contact form', 'Name, email and message, with nothing superfluous.'],
      ['Any screen', 'A layout of its own for desktop, tablet and phone.'],
    ],
    stack: [
      ['HTML', 'A clear page structure: headings, sections, labels for buttons and images.'],
      ['SCSS', 'Styles section by section, with shared variables for colours, type and shadows.'],
      ['JavaScript', 'Opens and closes the menu. The brief asked for nothing more.'],
    ],
    gallery: [
      { src: '/img/pages/mibike/compare.webp', caption: 'Three models side by side' },
      { src: '/img/pages/mibike/details.webp', caption: 'The details' },
      { src: '/img/pages/mibike/contact.webp', caption: 'Contact form' },
    ],
  },
  nice_gadgets: {
    why: 'A study project at Mate Academy: turn a Figma design into a shop that works, not only into pages that look right.',
    built: 'The cart and the favourites are shared by the whole shop, so nothing is lost between pages. The rules of the cart are kept apart from the screens and covered by tests.',
    stack: [
      ['React + TypeScript', 'pages and components'],
      ['React Router', 'an address for every product'],
      ['REST API', 'catalogue data, loaded apart from the pages'],
      ['SCSS Modules', 'styles, light and dark theme'],
    ],
    role: 'Development', features: ['Filtering', 'Favourites', 'Cart', 'Product pages', 'REST API'],
    gallery: [
      { src: '/img/pages/nice_gadgets/catalogue.webp', caption: 'Catalogue' },
      { src: '/img/pages/nice_gadgets/product.webp', caption: 'Product page' },
      { src: '/img/pages/nice_gadgets/checkout.webp', caption: 'Checkout' },
      { src: '/img/pages/nice_gadgets/search.webp', caption: 'Search' },
      { src: '/img/pages/nice_gadgets/bag.webp', caption: 'The bag' },
      { src: '/img/pages/nice_gadgets/dark.webp', caption: 'The dark theme' },
    ],
  },
  nice_cafe: {
    why: 'An experiment: let one 3D object lead the visitor through the whole page of a coffee house.',
    built: 'The bean lives in one fixed scene behind the page. The sections slide over it and leave gaps where it shows through, so a single 3D scene is enough for the whole site.',
    stack: [
      ['React + TypeScript', 'the page and its sections'],
      ['Three.js', 'the bean in the browser'],
      ['Blender', 'the model of the bean'],
      ['SCSS', 'type, colours and layout'],
    ],
    role: 'Design & development', features: ['3D bean in Blender', 'Three.js', 'Scroll-driven turn'],
    gallery: [
      { src: '/img/pages/savva/matcha.webp', caption: 'A full-screen story' },
      { src: '/img/pages/savva/story.webp', caption: 'The shop through the day' },
      { src: '/img/pages/savva/menu.webp', caption: 'The menu board' },
      { src: '/img/pages/savva/signatures.webp', caption: 'Three house drinks' },
      { src: '/img/pages/savva/footer.webp', caption: 'The way there and the opening hours' },
    ],
  },
  coffee_shop: {
    why: 'My own Figma concept of a coffee store, taken all the way to an interface you can click through.',
    built: 'Every product has its own page with sizes and allergens, and under it three more to try, picked by shared tags. So the menu leads on instead of ending.',
    stack: [
      ['React', 'the interface and the cart'],
      ['React Router', 'a page for every product'],
      ['Tailwind CSS', 'styles and the responsive layout'],
    ],
    role: 'Design & development', features: ['Product catalogue', 'Cart', 'Interactive map'],
    gallery: [
      { src: '/img/pages/brewhaus/menu.webp', caption: 'Menu' },
      { src: '/img/pages/brewhaus/product.webp', caption: 'A drink and its options' },
      { src: '/img/pages/brewhaus/cart.webp', caption: 'Cart' },
      { src: '/img/pages/brewhaus/locations.webp', caption: 'Coffee shops on the map' },
    ],
  },
  game_2048: {
    role: 'Development',
    why: 'A Mate Academy project where the point was not to draw a board but to think the rules through: when tiles merge, how much a move is worth and when the game is over.',
    built: 'The rules live in a class of their own that knows nothing about the page, so they can be tested without a browser.\nMerging is described only once, for a move to the left. The other three directions are brought down to it: the board is turned, makes the move and is turned back. Less code, fewer places for a mistake.',
    features: [
      ['Arrow keys and swipes', 'The keyboard and touch trigger the very same moves.'],
      ['Score', 'Grows by the sum of every merged pair.'],
      ['New tiles', 'Usually a two, and only one time in ten a four.'],
      ['The end of the game', 'It notices a win by itself, and the moment when no moves are left.'],
    ],
    stack: [
      ['JavaScript', 'The rules, the controls and the updates of the board.'],
      ['SCSS', 'A colour for every number and a board that fits any screen.'],
      ['HTML', 'The board, the score and the messages to the player.'],
    ],
  },
  portfolio: {
    role: 'Design & development',
    why: 'I needed one place for my projects, my client work and the things I am learning. At the time it was a first attempt: I wanted to see what a portfolio of mine could be.\nWhat came next is in front of you. The site you are looking at now holds the same projects, but here I gave myself more freedom and added visual effects, 3D and play. I enjoy that kind of presentation where it fits.',
    built: 'Apart from React itself, the finished site contains no third-party library. The gallery, the menu and the language switch are written by hand, which keeps the page light.\nThe texts are stored apart from the components. If a line is missing in one of the translations, the project simply will not build, so nobody ever meets an empty space.',
    features: [
      ['Project cards', 'The task, the role, the tools and the links, all in one format.'],
      ['Galleries', 'Real product screens, with client data hidden.'],
      ['About me', 'Education, experience and where I am heading.'],
      ['Multilingual', 'English, French and Russian.'],
    ],
    stack: [
      ['React', 'Puts the page together from small independent blocks.'],
      ['TypeScript', 'Makes sure every project and every translation has all it needs.'],
      ['SCSS Modules', 'Styles sit next to their block and draw on one shared set of colours and sizes.'],
    ],
  },
};
