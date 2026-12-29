// The sites themselves, working inside an open project.
//   demo/theatre     a harmless copy with a ready account: a ticket can be "bought", nothing is booked (fruit-reel/capture/mock/theatre/build.sh)
//   demo/soloway     a still copy of the page in three languages: it scrolls, the form rests (fruit-reel/capture/mock/soloway/snapshot.mjs)
//   demo/portfolio   the first portfolio, kept here because this one takes its address (fruit-reel/capture/mock/portfolio/copy.sh)
//   demo/bearlycopy  a MacBook with the app at its notch, playing its story; the views are drawn by the app itself (fruit-reel/capture/mock/bearlycopy)
//   the rest         the published sites, on the same host as this one
const here = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const HOST = here ? '' : 'https://banderos14.github.io';
const demo = (path: string) => `${import.meta.env.BASE_URL}demo/${path}`;

export interface LiveSite {
  src: string;
  /** What a phone or a tablet lies on: img/grounds/<name>.webp, the same as under this site in the films. */
  ground: string;
  /** The colour of the picture along its top edge, where the page has no colour of its own there. */
  top?: [number, number, number];
  /** Opens with a curtain: it is shown anew on every device. */
  curtain?: boolean;
  /** A game: it does not scroll by itself, and is shown in a smaller window, so larger to the eye. */
  game?: boolean;
  /** An app for the Mac, on a MacBook of its own: there is nothing to scroll, and no other device to put it on. */
  mac?: boolean;
}

export const LIVE: Record<string, LiveSite> = {
  tete_a_tete: { src: demo('theatre/index.html'), ground: 'theatre', curtain: true },
  soloway: { src: demo('soloway/ua.html'), ground: 'soloway' },
  nice_gadgets: { src: `${HOST}/react_phone-catalog/`, ground: 'gadgets' },
  nice_cafe: { src: `${HOST}/nice-cafe-landing/`, ground: 'savva' },
  coffee_shop: { src: `${HOST}/Coffee-shop/`, ground: 'brewhaus' },
  mibike: { src: `${HOST}/layout_landing-page/`, ground: 'mibike', top: [23, 25, 26] },
  portfolio: { src: demo('portfolio/index.html'), ground: 'portfolio' },
  bearlycopy: { src: demo('bearlycopy/index.html'), ground: 'portfolio', mac: true },
  game_2048: { src: `${HOST}/js_2048_game/`, ground: 'game', game: true },
};
