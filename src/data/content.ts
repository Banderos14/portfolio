// Copy for the prototype. Facts come from the existing portfolio's en.ts, headlines are drafts.

export const EMAIL = 'anton.shyshenko@gmail.com';
export const SITE = 'https://banderos14.github.io';

export const socials = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/anton-shyshenko-82798b310/' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/Banderos14' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/ssshyshenko/' },
] as const;

export const hero = {
  // DRAFT headline: edit freely.
  title: ['Websites that keep', 'working after launch.'],
  sub: 'Frontend engineer in Nice. I build web products end to end, from layout to payments, and stay for what happens after launch.',
};



export interface Service {
  id: string;
  title: string;
  problem: string;
  detail: string;
  tags: string[];
}

export const services: Service[] = [
  {
    id: 'interfaces',
    title: 'Product interfaces',
    problem: 'A screen that looks fine and confuses people.',
    detail:
      'I build the interface around one path: from the first visit to the result a person came for. State, data from the API and every edge case are handled in React and TypeScript, and checked on real screens, not only on the one it was designed for.',
    tags: ['React interface', 'Typed API layer', 'Responsive'],
  },
  {
    id: 'booking',
    title: 'Booking & payments',
    problem: 'Reservations handled by hand.',
    detail:
      'Online booking, card payments through Stripe and QR tickets that staff scan at the door. It runs in production for a theatre in Nice: visitors book and pay on their own, ticket sales grew 2.5× between mid-August and December 2026, and the team sees every booking as it happens.',
    tags: ['Booking flow', 'Stripe payments', 'QR tickets'],
  },
  {
    id: 'admin',
    title: 'Admin & operations',
    problem: 'A team that lives in spreadsheets.',
    detail:
      'One admin panel for what the team does every day: bookings, check-in, filters and newsletters. It is shaped around the people who use it, so they can run the product without calling a developer.',
    tags: ['Admin panel', 'Check-in', 'Newsletters'],
  },
  {
    id: 'auth',
    title: 'Auth & data',
    problem: 'Accounts that are hard to trust.',
    detail:
      'Sign-in, roles and data rules done properly, with Firebase Auth, Firestore and protected flows. Security and accessibility are checked as part of the work, not assumed.',
    tags: ['Firebase Auth', 'Firestore rules', 'Protected flows'],
  },
  {
    id: 'multilingual',
    title: 'Multilingual products',
    problem: 'One language, many visitors.',
    detail:
      'Content in English, French and Russian with a language switch that does not break the layout. Longer words, different forms and local dates are planned for from the start, not patched in at the end.',
    tags: ['EN / FR / RU', 'Language switch', 'Localised content'],
  },
  {
    id: 'tooling',
    title: 'Tooling & practice',
    problem: 'Slow, repetitive work.',
    detail:
      'AI agents, custom skills and small tools that speed up development, while the fundamentals (architecture, security, accessibility) are still checked by hand.',
    tags: ['AI agents', 'Custom skills', 'Small dev tools'],
  },
];

export const about = {
  title: ['One engineer, from', 'brief to launch.'],
  intro: ['I’m Anton Shyshenko,', 'a frontend engineer.'],
  // The three blocks are the texts from the existing portfolio's About page, verbatim.
  blocks: [
    {
      id: 'profile',
      title: 'Profile',
      paragraphs: [
        'I’m a frontend engineer, 22, born in Ukraine and currently living in Nice. I’m finishing a Master’s in Computer Science and, alongside it, a full-stack programme at Mate Academy. I started working on real projects early, to learn what courses and books don’t teach: requirements that keep changing, real users, and responsibility for a product after launch. I have two commercial projects. The first is the platform for Tête-à-Tête, a theatre in Nice. The second is the website of Soloway, an art studio and school, which is currently in development.',
      ],
    },
    {
      id: 'product',
      title: 'Product work',
      paragraphs: [
        'I wanted experience on real projects, so I began building and maintaining commercial web products: from landing pages to admin panels that teams use every day. I usually take a project end to end, from design and layout to payments and launch. The largest is the platform for Tête-à-Tête, a theatre in Nice. Visitors book and pay online and get tickets with a QR code. The team runs bookings, check-in and newsletters from a single admin panel. The system already has more than 250 registered users and more than 200 bookings, ticket sales are up 2.5× (mid-August to December 2026) and the site has earned back the cost of the productions within six months.',
      ],
    },
    {
      id: 'direction',
      title: 'Direction',
      paragraphs: [
        'What draws me to frontend is not only design, which I’ve loved since childhood, and I have my own vision of how a product should look and feel. I also care about the link between engineering decisions and how people actually use a site: what visitors look for, where a flow becomes unclear, and what they expect to do next. Real projects taught me to look past a single screen, at a person’s whole path through the site, from the first visit to the result (for example: booked, paid, got the ticket), and at what happens after launch. It matters to me not only to make it look good, but to ship a working product that people find easy and comfortable to use.',
        'Going forward, I want to know the backend as well as I know the frontend, so I can grow into a full-stack developer. I already work actively with AI agents and their different setups in development, and I want to get even better at it: I believe that is the future and that these tools noticeably speed up the work. At the same time, I don’t write blindly with AI: I watch security, architecture and accessibility, including for screen readers, and rely on the fundamentals. After that, I want to learn React Native, to build not only websites but mobile products too.',
      ],
    },
  ],
  groups: [
    {
      label: 'Frontend',
      items: [
        { name: 'HTML', href: 'https://developer.mozilla.org/docs/Web/HTML' },
        { name: 'CSS', href: 'https://developer.mozilla.org/docs/Web/CSS' },
        { name: 'JavaScript', href: 'https://developer.mozilla.org/docs/Web/JavaScript' },
        { name: 'TypeScript', href: 'https://www.typescriptlang.org' },
        { name: 'React', href: 'https://react.dev' },
        { name: 'Next.js', href: 'https://nextjs.org' },
        { name: 'Angular', href: 'https://angular.dev' },
        { name: 'Sass', href: 'https://sass-lang.com' },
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
        { name: 'Telegram', href: 'https://telegram.org' },
        { name: 'Gmail', href: 'mailto:anton.shyshenko@gmail.com' },
        { name: 'Zoom', href: 'https://zoom.us' },
        { name: 'Google Meet', href: 'https://meet.google.com' },
      ],
    },
  ],
  stats: [
    { value: 250, suffix: '+', label: 'people signed up on the theatre platform within 3 months of launch' },
    { value: 4, suffix: '', label: 'languages: I speak English, Russian, French and Ukrainian' },
    { value: 2, suffix: '+', label: 'years of development experience' },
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

export const askTargets = [
  { id: 'claude', label: 'Claude', url: (q: string) => `https://claude.ai/new?q=${q}` },
  { id: 'perplexity', label: 'Perplexity', url: (q: string) => `https://www.perplexity.ai/?q=${q}` },
  { id: 'chatgpt', label: 'ChatGPT', url: (q: string) => `https://chatgpt.com/?q=${q}` },
  { id: 'grok', label: 'Grok', url: (q: string) => `https://grok.com/?q=${q}` },
  { id: 'google', label: 'Google AI Mode', url: (q: string) => `https://www.google.com/search?udm=50&q=${q}` },
];
