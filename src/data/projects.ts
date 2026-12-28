// Projects and facts copied from the existing portfolio (banderos14.github.io, src/data + src/i18n/en.ts).
// Nothing here is new: if a fact is not in that repo, it is not here.

export interface Project {
  slug: string;
  title: string;
  year: number;
  status: string;
  context: string;
  desc: string;
  /** One line for the cards. */
  short: string;
  tags: string[];
  image: string;
  focus: string;
  /** Enlarges the picture round its focus, for a site that leaves most of the screen empty. */
  zoom?: number;
  /** Optional screen recording that fades in on hover and plays in the reel. */
  video?: string;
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
    short: "Booking, payment and QR tickets for a theatre in Nice.",
    desc: "A Russian-speaking French theatre in Nice was known mostly through social media: there was nowhere to see what was playing or to buy a ticket. I built that place: the programme, online booking and payment, QR tickets at the door and an admin panel for the team. Between mid-August and December 2026 sales grew 2.5×, all booking and payment moved online, and in half a year the site paid back the cost of the productions. The audience base keeps growing, newsletters bring people back, and the theatre is preparing new shows.",
    tags: ['React', 'TypeScript', 'Firebase', 'Stripe', 'Resend'],
    image: '/img/shots/tete-fr-1.webp',
    focus: '50% 50%',
    video: '/video/tete.mp4',
    live: 'https://www.theatre-teteatete.fr/',
    github: 'https://github.com/Banderos14/tete-a-tete-theatre',
  },
  {
    slug: 'soloway',
    title: 'Soloway',
    year: 2026,
    status: 'In development',
    context: 'Client project',
    short: "Website of an art studio and school in Nice, in three languages.",
    desc: 'Website for an art studio and school in Nice: directions, studio life, events, team and space. The landing page is published on its own domain; the second site, the full commercial one, is still in development.',
    tags: ['Next.js', 'TypeScript', 'Supabase', 'Multilingual'],
    image: '/img/shots/soloway-1.webp',
    focus: '50% 50%',
    video: '/video/soloway.mp4',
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
    tags: ['React', 'TypeScript', 'REST API', 'SCSS Modules'],
    image: '/img/shots/nice_gadgets-1.webp',
    focus: '50% 50%',
    video: '/video/nice_gadgets.mp4',
    live: 'https://banderos14.github.io/react_phone-catalog/',
    github: 'https://github.com/Banderos14/react_phone-catalog',
  },
  {
    slug: 'nice_cafe',
    title: 'Nice Café',
    year: 2026,
    status: 'Live',
    context: 'Own build',
    short: "Coffee house landing page with a 3D bean that turns as you scroll.",
    desc: 'Landing page with an interactive 3D coffee bean modelled in Blender and rendered with Three.js. It turns as you scroll.',
    tags: ['Three.js', 'Blender', 'JavaScript', 'SCSS'],
    image: '/img/shots/nice_cafe-1.webp',
    focus: '50% 50%',
    video: '/video/nice_cafe.mp4',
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
    video: '/video/brewhaus.mp4',
    live: 'https://banderos14.github.io/Coffee-shop/',
    github: 'https://github.com/Banderos14/Coffee-shop',
  },
  {
    slug: 'mibike',
    title: 'MiBike',
    year: 2026,
    status: 'Live',
    context: 'Figma to code',
    short: "E-bike landing page, built from a Figma design.",
    desc: "Figma-to-code landing page for an e-bike brand, with responsive layouts and scroll interactions.",
    tags: ['HTML', 'SCSS', 'JavaScript'],
    image: '/img/shots/mibike-1.webp',
    focus: '50% 50%',
    video: '/video/mibike.mp4',
    live: 'https://banderos14.github.io/layout_landing-page/',
    github: 'https://github.com/Banderos14/layout_landing-page/tree/develop',
  },
  {
    slug: 'portfolio',
    title: 'Portfolio v1.0',
    year: 2026,
    status: 'Live',
    context: 'Simple by design',
    short: "My first portfolio: simple on purpose.",
    desc: "The first version of my portfolio. I kept it deliberately simple: strong typography, a small visual system and lightweight interactions instead of animation-heavy UI, so the projects do most of the talking.",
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
    short: "The 2048 game, written from scratch.",
    desc: "2048 built from scratch, with tile movement and animations, keyboard and touch controls, and a local high score.",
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
    short: "A macOS app that keeps your AI agent’s answers.",
    desc: "A small macOS app (utility) that sits at the MacBook notch. When an AI agent (Claude Code, Codex) finishes a task, it saves the final answer exactly as written. One click copies it, so you can paste it into another AI chat or send it to a reviewer. Copy with Context also adds your request, the project, the files the agent wrote, and any screenshots or attachments, which you can carry over too.",
    tags: ['Swift', 'SwiftUI', 'AppKit', 'Python'],
    image: '/img/bearlycopy/details.webp',
    focus: '50% 30%',
    github: 'https://github.com/Banderos14/BearlyCopy',
  },
];

/** The projects shown on the landing page, in this order; the Work page lists all of them. */
export const HOME_SLUGS = ['tete_a_tete', 'soloway', 'nice_cafe'];
