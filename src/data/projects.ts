// Facts come from the earlier portfolio (banderos14.github.io) and from the projects' own repositories.
// If a fact cannot be found there, it is not here.

export interface Project {
  slug: string;
  title: string;
  year: number;
  status: string;
  context: string;
  /** What it is: beside the open project on the Work page. */
  desc: string;
  /** One line for the cards. */
  short: string;
  /** The landing page's own words about it, paragraph by paragraph, and what stands out (the word or figure, then what it means). */
  landing?: string[];
  figures?: Array<[string, string]>;
  tags: string[];
  image: string;
  focus: string;
  /** Enlarges the picture round its focus, for a site that leaves most of the screen empty. */
  zoom?: number;
  /** The site scrolled from top to bottom: plays on hover. The name of the film, without the ending (see components/Film). */
  video?: string;
  /** The film about the site, for those who would rather watch than press: in the gallery of the open project. */
  film?: string;
  /** It is kept in 4K too (see components/Film). */
  filmFull?: boolean;
  live?: string;
  github?: string;
}

export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const projects: Project[] = [
  {
    slug: 'tete_a_tete',
    title: 'Tête-à-Tête Theatre',
    year: 2026,
    status: 'In production',
    context: 'Client project',
    short: 'Booking, payment and QR tickets for a theatre in Nice.',
    figures: [
      ['×2.5', 'ticket sales, mid-August to December 2026'],
      ['Online', 'most bookings and payments happen here'],
      ['6 months', 'to earn back the cost of the productions'],
    ],
    desc: 'Tête-à-Tête stages plays in Russian in Nice. I designed and built the site where a visitor does everything in one go: chooses a play, books seats, pays by card and receives a ticket with a QR code. The team, for its part, runs bookings, welcomes guests at the door and sends invitations to new productions, all from a single panel.',
    landing: [
      'Tête-à-Tête stages plays in Russian in Nice. I designed and built the site that takes a visitor all the way, from A to Z: choose a play, book the seats, pay by card and receive a ticket with a QR code. The team runs bookings, welcomes guests at the door and invites them to new productions from a single panel.',
      'The interface was made for the atmosphere and the character of the theatre. Black, red and white: the palette of the stage was set on the first day, and every screen is built on it.',
    ],
    tags: ['React', 'TypeScript', 'Firebase', 'Stripe', 'Resend'],
    image: '/img/shots/tete-1.webp',
    focus: '50% 50%',
    video: '/video/tete',
    film: '/video/tete-tour',
    filmFull: true,
    live: 'https://www.theatre-teteatete.fr/',
    github: 'https://github.com/Banderos14/tete-a-tete-theatre',
  },
  {
    slug: 'soloway',
    title: 'Soloway',
    year: 2026,
    status: 'In development',
    context: 'Client project',
    short: 'Website of an art studio and school in Nice.',
    figures: [
      ['Multilingual', 'Russian, Ukrainian and French'],
      ['Instant', 'a request from the site reaches the team in Telegram'],
      ['Online school', 'a platform of its own, already in development'],
    ],
    desc: 'Soloway brings singing, dance, theatre, drawing and creative workshops together under one roof. The site shows what is taught here, who teaches it and what goes on behind the scenes: in short videos from classes and performances, and in the story of how the space itself came to be. It is already live. The next stage, a separate online platform for the Soloway school, is in development.',
    landing: [
      'A large art space in Nice that brings singing, dance, theatre, drawing and creative workshops together under one roof. The site shows what is taught here, who teaches it and how the studio lives behind the scenes: in short videos of classes and performances, and in the story of how the space itself was made.',
      'Every request is saved in a database and reaches the team in Telegram at once, so not one of them gets lost. The site is live, and the next stage, a separate online platform for the Soloway school, is in development.',
    ],
    tags: ['Next.js', 'TypeScript', 'Supabase', 'Multilingual'],
    image: '/img/shots/soloway-1.webp',
    focus: '50% 50%',
    video: '/video/soloway',
    film: '/video/soloway-tour',
    live: 'https://www.soloway-artspace.fr/',
  },
  {
    slug: 'nice_gadgets',
    title: 'Nice Gadgets',
    year: 2026,
    status: 'Live',
    context: 'Mate Academy · Figma to code',
    short: "Online shop: catalogue, filters, favourites and cart.",
    desc: "Mate Academy project built from a Figma design: an e-commerce catalogue with filtering, favourites, cart, product pages and REST API data.",
    landing: [
      'A study project at Mate Academy: turn a Figma design into a shop that works, not only into pages that look right. A catalogue with filters, favourites, a cart and product pages, with the data coming from a REST API.',
      'The cart and the favourites are shared by the whole shop, so nothing is lost between pages. The rules of the cart are kept apart from the screens and covered by tests.',
    ],
    tags: ['React', 'TypeScript', 'REST API', 'SCSS Modules'],
    image: '/img/shots/nice_gadgets-1.webp',
    focus: '50% 50%',
    video: '/video/nice_gadgets',
    film: '/video/nice_gadgets-tour',
    live: 'https://banderos14.github.io/react_phone-catalog/',
    github: 'https://github.com/Banderos14/react_phone-catalog',
  },
  {
    slug: 'nice_cafe',
    title: 'SAVVA',
    year: 2025,
    status: 'Live',
    context: 'Own build',
    short: "Coffee house landing page with a 3D bean that turns as you scroll.",
    figures: [
      ['3D bean', 'built in Blender'],
      ['7 sections', 'it leads you through'],
    ],
    landing: [
      'I love experimenting with 3D: it gives a site its zest, as long as there is logic behind it. So I modelled a coffee bean in Blender, brought it to the web with Three.js and built the concept of a coffee house around it. The bean lives in one still scene behind the page, and the sections pass over it.',
      'There is 3D in the portfolio you are looking at, too. On its Wish page, models prepared in Blender come together in a cut-scene of their own.',
    ],
    desc: 'A landing page of a coffee house with one 3D object at its heart: a coffee bean modelled in Blender. It hangs behind the page and turns as you scroll past the menu, the gallery and the address.',
    tags: ['React', 'TypeScript', 'Three.js', 'Blender'],
    image: '/img/shots/savva-1.webp',
    focus: '50% 50%',
    video: '/video/savva',
    film: '/video/savva-tour',
    live: 'https://banderos14.github.io/nice-cafe-landing/',
    github: 'https://github.com/Banderos14/nice-cafe-landing',
  },
  {
    slug: 'coffee_shop',
    title: 'Brewhaus',
    year: 2025,
    status: 'Concept',
    context: 'Own Figma concept',
    short: "Coffee store concept: catalogue, cart and map.",
    desc: "Own Figma concept and implementation: a responsive coffee-store interface with product catalogue, cart and an interactive map.",
    tags: ['React', 'React Router', 'Tailwind CSS'],
    image: '/img/shots/coffee_shop-1.webp',
    focus: '50% 50%',
    video: '/video/brewhaus',
    film: '/video/brewhaus-tour',
    live: 'https://banderos14.github.io/Coffee-shop/',
    github: 'https://github.com/Banderos14/Coffee-shop',
  },
  {
    slug: 'mibike',
    title: 'MiBike',
    year: 2026,
    status: 'Live',
    context: 'Figma to code',
    short: 'E-bike landing page, built from a Figma design.',
    desc: 'MiBike turns a finished Figma design into a living page for an e-bike brand. A bold first screen, three models with descriptions and prices, a closer look at the details and a contact form take the visitor from a first impression to a question for the seller. The page looks equally composed on a wide monitor and on a phone.',
    tags: ['HTML', 'SCSS', 'JavaScript'],
    image: '/img/shots/mibike-1.webp',
    focus: '50% 50%',
    video: '/video/mibike',
    film: '/video/mibike-tour',
    live: 'https://banderos14.github.io/layout_landing-page/',
    github: 'https://github.com/Banderos14/layout_landing-page/tree/develop',
  },
  {
    slug: 'portfolio',
    title: 'Portfolio v1.0',
    year: 2026,
    status: 'Live',
    context: 'Own project',
    short: 'My first portfolio, in a flat 2D style.',
    desc: 'This is where my portfolio began. I wanted to work in a 2D style: flat shapes, large type, clean colours. I put together several colour palettes, kept the interactions light and deliberately left out needless animation, so that the main accent stayed on my work.',
    tags: ['React', 'TypeScript', 'SCSS Modules'],
    image: '/img/shots/portfolio-1.webp',
    focus: '50% 50%',
    live: 'https://banderos14.github.io/',
    github: 'https://github.com/Banderos14/banderos14.github.io',
  },
  {
    slug: 'game_2048',
    title: '2048',
    year: 2026,
    status: 'Live',
    context: 'Built from scratch',
    short: 'The 2048 game, written from scratch.',
    desc: 'The famous puzzle on a 4×4 board: slide the tiles, add up equal numbers and make your way to 2048. I wrote it in plain JavaScript, with no engine and no libraries. On a computer you play with the arrow keys, on a phone with swipes.',
    tags: ['JavaScript', 'SCSS', 'HTML'],
    image: '/img/shots/game_2048-1.webp',
    focus: '50% 45%',
    zoom: 1.35,
    live: 'https://banderos14.github.io/js_2048_game/',
    github: 'https://github.com/Banderos14/js_2048_game/tree/develop',
  },
  {
    slug: 'bearlycopy',
    title: 'BearlyCopy',
    year: 2026,
    status: 'macOS app',
    context: 'Own product',
    short: 'A macOS app that keeps your AI agent’s answers.',
    desc: 'BearlyCopy lives at the MacBook notch. When an AI agent, Claude Code or Codex, finishes a task, the app saves its final answer word for word. One click and the answer is ready for another chat or for a human reviewer. If you like, your request, the project, the files it created and screenshots travel with it.',
    tags: ['Swift', 'SwiftUI', 'AppKit', 'Python'],
    image: '/img/shots/bearlycopy-1.webp',
    focus: '50% 0%',
    video: '/video/bearlycopy',
    film: '/video/bearlycopy-tour',
    github: 'https://github.com/Banderos14/BearlyCopy',
  },
];

/** The projects shown on the landing page, in this order; the Work page lists all of them. */
export const HOME_SLUGS = ['tete_a_tete', 'soloway', 'nice_gadgets', 'nice_cafe'];
