// Copy for the prototype. Facts come from the existing portfolio's en.ts, headlines are drafts.

export const EMAIL = 'anton.shyshenko@gmail.com';
export const SITE = 'https://antonshyshenko.com';

export const socials = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/anton-shyshenko-82798b310/' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/Banderos14' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/ssshyshenko/' },
] as const;

export const hero = {
  title: ['I build websites where people', 'book, buy and pay online.'],
  sub: 'Full-stack engineer, frontend-focused. I make landing pages, online shops and CRM systems that are easy and pleasant to use, not just nice to look at.',
};



export interface Service {
  id: string;
  title: string;
  problem: string;
  detail: string;
  tags: string[];
  /** The slugs of the projects where it has been done. */
  projects: string[];
  /** It can be seen on this very site too, on the Wish page. */
  here?: boolean;
}

// Each line stands on work that can be looked at (`projects`): a promise without one is left out.
export const services: Service[] = [
  {
    id: 'websites',
    title: 'Websites & landing pages',
    problem: 'People look at the page and still don’t know what you do.',
    detail:
      'A site that says in the first few seconds who you are, what you offer and what to do next. I take it from the first sketch to launch: structure, design, phones and tablets, speed and search engines. After launch I stay for changes and fixes.',
    tags: ['Design & build', 'Every screen size', 'Launch & support'],
    projects: ['soloway'],
  },
  {
    id: 'booking',
    title: 'Booking & payments',
    problem: 'Reservations handled by hand.',
    detail:
      'Online booking, card payments through Stripe and QR tickets that staff scan at the door. It already works for a theatre in Nice: visitors book and pay on their own, ticket sales grew 2.5× between mid-August and December 2026, and the team sees every booking as it happens.',
    tags: ['Online booking', 'Stripe payments', 'QR tickets'],
    projects: ['tete_a_tete'],
  },
  {
    id: 'admin',
    title: 'CRM systems & accounts',
    problem: 'A team that lives in one panel, not in spreadsheets.',
    detail:
      'A CRM built around the way the team works: clients and their history, bookings, check-in, filters and newsletters in one place, so that nobody has to call a developer. People sign in with their own role and see only what they should. The rules are kept on the server, so they cannot be got round from the browser.',
    tags: ['CRM system', 'Sign-in & roles', 'Newsletters'],
    projects: ['tete_a_tete'],
  },
  {
    id: 'shops',
    title: 'Online shops',
    problem: 'People find the product and get lost on the way to the cart.',
    detail:
      'A catalogue with filters, product pages, favourites and a cart that keeps its contents from page to page, as easy to use on a phone as on a laptop. I have built two shops of my own, for electronics and for coffee; you can walk through both of them right here.',
    tags: ['Catalogue & filters', 'Cart', 'Phone first'],
    projects: ['nice_gadgets', 'coffee_shop'],
  },
  {
    id: 'motion',
    title: '3D & motion',
    problem: 'A site that looks like everyone else’s.',
    detail:
      'Models prepared in Blender and brought to life in the browser with Three.js, and movement that leads the eye instead of getting in the way. You can see how it works right on this site: on the Wish page a fruit is pressed into a can. And on the SAVVA site a coffee bean turns behind the whole page. For those who ask their device for less motion, it stays calm.',
    tags: ['Three.js', 'Blender', 'Animation'],
    here: true,
    projects: ['nice_cafe'],
  },
  {
    id: 'multilingual',
    title: 'Multilingual sites',
    problem: 'One language, many visitors.',
    detail:
      'The theatre speaks Russian and French, the art studio Russian, Ukrainian and French, and this site English, French and Russian. Longer words, different forms and local dates are planned for from the start, so switching the language does not break the page.',
    tags: ['2 or 3 languages', 'Language switch', 'Local dates'],
    projects: ['tete_a_tete', 'soloway'],
  },
  {
    id: 'tooling',
    title: 'Tools & automation',
    problem: 'The same small task, over and over.',
    detail:
      'Small programs and AI agents that take over the repetitive part of the work. BearlyCopy is one of them: I was tired of copying the AI’s answers by hand and built a Mac app for it. Architecture, security and accessibility I still check myself.',
    tags: ['AI agents', 'Small tools', 'Mac app'],
    projects: ['bearlycopy'],
  },
];

export const about = {
  title: ['One engineer,', 'from brief to launch.'],
  intro: 'I’m Anton Shyshenko, a full-stack engineer.',
  blocks: [
    {
      id: 'profile',
      title: 'Profile',
      paragraphs: [
        'I’m a full-stack engineer with a focus on frontend, 22, born in Ukraine. I’m finishing a Master’s in Computer Science and, alongside it, already completing a full-stack programme at Mate Academy. I started working on real projects early, to learn what courses and books don’t teach: requirements that keep changing, real users, and responsibility for a product after launch. At the moment I have two commercial projects. The first is the platform for Tête-à-Tête, a theatre in Nice. The second is the website of Soloway, an art studio, school and online school, which is currently in development.',
      ],
    },
    {
      id: 'product',
      title: 'Product work',
      paragraphs: [
        'I wanted experience on real projects, so I began building and maintaining commercial web products: from landing pages to CRM systems that teams use every day. I usually take a project end to end, from design and layout to payments and launch. The largest is the platform for Tête-à-Tête, a theatre in Nice. Visitors book and pay online and get tickets with a QR code. The team runs bookings, check-in and newsletters from a single CRM system. The system already has more than 250 registered users and more than 200 bookings, ticket sales are up 2.5× (mid-August to December 2026) and the site has earned back the cost of the productions within six months.',
      ],
    },
    {
      id: 'direction',
      title: 'Direction',
      paragraphs: [
        'What draws me to frontend is not only design, which I’ve loved since childhood and where I have my own vision of how a product should look and feel. I also care about the link between engineering decisions and how people actually use a site: what visitors look for, where a flow becomes unclear, and what they expect to do next on the page (where to click, what to open). Real projects taught me to look past a single screen, at a person’s whole path through the site, from the first visit to the result (for example: booked, paid, got the ticket), and at what happens after launch. It matters to me not only to make it look good, but to ship a working product that people find easy and comfortable to use.',
        'Going forward, I want to know the backend as well as I know the frontend. I already work actively with AI agents and their different setups in development, and I want to get even better at it: I believe that is the future and that these tools noticeably speed up the work. At the same time, I don’t write blindly with AI: I watch security, architecture and accessibility, including for screen readers, and rely on the fundamentals. After that, I want to learn React Native, to build not only websites but mobile products too.',
      ],
    },
  ],
  groups: [
    {
      label: 'Frontend',
      items: [
        { name: 'HTML', href: 'https://developer.mozilla.org/docs/Web/HTML' },
        { name: 'CSS', href: 'https://developer.mozilla.org/docs/Web/CSS' },
        { name: 'Sass', href: 'https://sass-lang.com' },
        { name: 'JavaScript', href: 'https://developer.mozilla.org/docs/Web/JavaScript' },
        { name: 'TypeScript', href: 'https://www.typescriptlang.org' },
        { name: 'React', href: 'https://react.dev' },
        { name: 'Next.js', href: 'https://nextjs.org' },
        { name: 'Angular', href: 'https://angular.dev' },
      ],
    },
    {
      label: 'Backend',
      items: [
        { name: 'Node.js', href: 'https://nodejs.org' },
        { name: 'Firebase', href: 'https://firebase.google.com' },
        { name: 'Supabase', href: 'https://supabase.com' },
        { name: 'Stripe', href: 'https://stripe.com' },
        { name: 'Resend', href: 'https://resend.com' },
        { name: 'Vercel', href: 'https://vercel.com' },
      ],
    },
    {
      label: '3D & motion',
      items: [
        { name: 'Three.js', href: 'https://threejs.org' },
        { name: 'Motion', href: 'https://motion.dev' },
        { name: 'Blender', href: 'https://www.blender.org' },
        { name: 'Figma', href: 'https://www.figma.com' },
      ],
    },
    {
      label: 'Tools',
      items: [
        { name: 'Tailwind', href: 'https://tailwindcss.com' },
        { name: 'Claude Code', href: 'https://claude.com/product/claude-code' },
        { name: 'GitHub', href: 'https://github.com/Banderos14' },
      ],
    },
    {
      label: 'Communication',
      items: [
        { name: 'WhatsApp', href: 'https://wa.me/33749661940' },
        { name: 'Telegram', href: 'https://t.me/ShiSha1401' },
        { name: 'Gmail', href: 'mailto:anton.shyshenko@gmail.com' },
        { name: 'Zoom', href: 'https://zoom.us' },
        { name: 'Google Meet', href: 'https://meet.google.com' },
      ],
    },
  ],
  stats: [
    { value: 250, suffix: '+', label: 'people signed up on the theatre platform within 3 months of launch' },
    { value: 4, suffix: '', label: 'languages: I speak English, Russian, French and Ukrainian' },
    { value: 3, suffix: '+', label: 'years of development experience' },
  ],


};

export const askQuestions = [
  'What does a site cost?',
  'Can my team edit the site without a developer?',
  'Has he shipped payments in production?',
  'Which parts of this portfolio are verified?',
  'What happens after launch?',
];

// Results, told like reviews but signed as what they are (`by`): no client is quoted here until they have written and approved the words.
export const proofCards = [
  { name: 'Tête-à-Tête', field: 'Industry · Theatre', by: 'The result of the platform', back: 'We launched in mid-August, and by the end of December 2026 ticket sales had grown 2.5 times. Any seat can now be booked and paid for online, at any hour of the day.' },
  { name: 'Soloway', field: 'Industry · Art studio & school', by: 'The result of the site', back: 'The atmosphere of the studio has moved onto the screen, and people have come to recognise the school. Original illustrations and a design we worked out together led us to this result.' },
  { name: 'BearlyCopy', field: 'Industry · Developer tools', by: 'Anton, its author and first user', back: 'I made this tool for myself: I was tired of finding and copying the AI’s answers by hand. Now the last one is always within reach. I use it myself, and I really like it.' },
];

export const askPrompt = `Review the portfolio of Anton Shyshenko at ${SITE}. What is verified, what is only a claim, and what should I ask him directly?`;

// In this order everywhere on the site. Gemini opens in Google's AI Mode, which runs on it and, unlike its own page, takes a question from a link.
export const askTargets = [
  { id: 'chatgpt', label: 'ChatGPT', url: (q: string) => `https://chatgpt.com/?q=${q}` },
  { id: 'claude', label: 'Claude', url: (q: string) => `https://claude.ai/new?q=${q}` },
  { id: 'google', label: 'Google Gemini', url: (q: string) => `https://www.google.com/search?udm=50&q=${q}` },
  { id: 'perplexity', label: 'Perplexity', url: (q: string) => `https://www.perplexity.ai/?q=${q}` },
  { id: 'grok', label: 'Grok', url: (q: string) => `https://grok.com/?q=${q}` },
];
