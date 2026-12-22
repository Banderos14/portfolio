// Extra detail for the work page, carried over from the earlier portfolio (banderos14.github.io): its texts, feature lists and galleries.

export interface Shot {
  src: string;
  caption: string;
}

export interface Details {
  role: string;
  features?: string[];
  how?: string[];
  audience?: string;
  gallery?: Shot[];
}

export const details: Record<string, Details> = {
  tete_a_tete: {
    role: 'Design & development',
    features: ['Ticketing', 'Online payments', 'QR check-in', 'Admin panel', 'Booking management', 'Accounts & auth', 'Email & newsletters', 'RU / FR content'],
    gallery: [
      { src: '/img/tete/home-fr.webp', caption: 'Public site' },
      { src: '/img/tete/tickets.webp', caption: 'Customer tickets' },
      { src: '/img/tete/admin.webp', caption: 'Admin overview' },
      { src: '/img/tete/checkin.webp', caption: 'QR check-in' },
      { src: '/img/tete/bookings.webp', caption: 'Booking admin' },
      { src: '/img/tete/mailing.webp', caption: 'Mailing tools' },
    ],
  },
  bearlycopy: {
    role: 'Design & development',
    features: ['Exact copy of the answer', 'Copy with Context', 'Files & screenshots', 'Claude Code + Codex', 'Secret check', 'Works offline', 'Notch panel', 'Answer history'],
    how: ['Work as usual in your AI agent.', 'Hover the notch: the last answer is already saved.', 'Press Copy Answer, or Copy with Context, and paste anywhere.'],
    audience:
      'For people who work with two AIs on one project: make the plan in one, build in the other, and move the answers between them. Not for everyone. macOS 14+, Apple Silicon. No account, no internet.',
    gallery: [
      { src: '/img/bearlycopy/peek.webp', caption: 'Quick Peek at the notch' },
      { src: '/img/bearlycopy/details.webp', caption: 'Details view' },
      { src: '/img/bearlycopy/context.webp', caption: 'Copy with Context' },
      { src: '/img/bearlycopy/attach.webp', caption: 'Attachments' },
      { src: '/img/bearlycopy/flow.webp', caption: 'How it works' },
      { src: '/img/bearlycopy/bear.webp', caption: 'Bearly the bear' },
    ],
  },
  soloway: { role: 'Development', features: ['Directions', 'Studio life', 'Events', 'Team', 'Space', 'UA / RU / FR'] },
  mibike: { role: 'Development' },
  nice_gadgets: { role: 'Development', features: ['Filtering', 'Favourites', 'Cart', 'Product pages', 'REST API'] },
  nice_cafe: { role: 'Design & development', features: ['3D bean in Blender', 'Three.js', 'Scroll-driven turn'] },
  coffee_shop: { role: 'Design & development', features: ['Product catalogue', 'Cart', 'Interactive map'] },
  game_2048: { role: 'Development', features: ['Tile animations', 'Keyboard and touch', 'Local high score'] },
  portfolio: { role: 'Design & development' },
};
