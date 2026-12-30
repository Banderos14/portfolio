// The sites themselves, working inside an open project.
//   demo/theatre     a harmless copy with a ready account: a ticket can be "bought", nothing is booked (fruit-reel/capture/mock/theatre/build.sh)
//   demo/soloway     a still copy of the page in three languages: it scrolls, the form rests (fruit-reel/capture/mock/soloway/snapshot.mjs)
//   demo/portfolio   a copy of the first portfolio (banderos14.github.io), on this host for the frame's sake (fruit-reel/capture/mock/portfolio/copy.sh)
//   demo/bearlycopy  a MacBook with the app at its notch, playing its story; the views are drawn by the app itself (fruit-reel/capture/mock/bearlycopy)
//   the rest         the sites on GitHub Pages, put beside this one when it is published (.github/workflows/deploy.yml): the frame can press
//                    their switches only on its own host. While developing, the server fetches them (vite.config.ts)
const demo = (path: string) => `${import.meta.env.BASE_URL}demo/${path}`;

export interface LiveSite {
  src: string;
  /** What a phone or a tablet lies on: img/grounds/<name>.webp, the same as under this site in the films. */
  ground: string;
  /** The colour of the picture along its top edge, where the page has no colour of its own there. */
  top?: [number, number, number];
  /** What it keeps its theme under, and the one it opens with, whatever the visitor's system prefers. */
  theme?: [key: string, value: string];
  /** Photographs it would fetch only when they are asked for (name, widths): fetched beforehand, so that nothing opens empty. `sizes` as it has them. */
  photos?: { path: string; sizes: string; files: Array<[name: string, widths: number[]]> };
  /** The pointer it draws itself: here the portfolio's own one goes on over it. */
  pointer?: string;
  /** Opens with a curtain: not before somebody is looking. */
  curtain?: boolean;
  /** There is a test account in it: whatever is changed there stays in the visitor's own window, until the page is loaded again. */
  test?: boolean;
  /** A game: it does not scroll by itself, and is shown in a smaller window, so larger to the eye. */
  game?: boolean;
  /** An app for the Mac, on a MacBook of its own: there is nothing to scroll, and no other device to put it on. */
  mac?: boolean;
}

export const LIVE: Record<string, LiveSite> = {
  tete_a_tete: { src: demo('theatre/index.html'), ground: 'theatre', curtain: true, test: true },
  soloway: { src: demo('soloway/ua.html'), ground: 'soloway' },
  nice_gadgets: { src: '/react_phone-catalog/', ground: 'gadgets', theme: ['nice_gadgets_theme', 'light'] },
  nice_cafe: {
    src: '/nice-cafe-landing/',
    ground: 'savva',
    pointer: '.hero-stage__cursor',
    photos: { path: '/nice-cafe-landing/photos/', sizes: 'max(100vw, 175vh)', files: [
      ['barista-steam', [1280, 1920, 2880, 3840]],
      ['pastry-case', [1280, 1920, 2880, 3840]],
      ['matcha-duo', [1280, 1920, 2880, 3840]],
      ['room-glass', [1280, 1920, 2880, 3840]],
    ] },
  },
  coffee_shop: { src: '/Coffee-shop/', ground: 'brewhaus' },
  mibike: { src: '/layout_landing-page/', ground: 'mibike', top: [23, 25, 26] },
  portfolio: { src: demo('portfolio/index.html'), ground: 'portfolio' },
  bearlycopy: { src: demo('bearlycopy/index.html'), ground: 'portfolio', mac: true },
  game_2048: { src: '/js_2048_game/', ground: 'game', game: true },
};
