/** Every address of the site. The build writes a file for each (vite.config.ts), so that the server knows them too. */
const KNOWN = /^\/(wish|terms|works(\/\w+)?)?$/;

/**
 * Before the page starts: an address of the old kind (/#/works) becomes the new one (/works), a slash at the end goes, and whatever
 * the site does not have leads to its front page.
 */
export function tidyAddress() {
  const { pathname, search, hash } = window.location;
  const asked = hash.startsWith('#/') ? hash.slice(1).split('?')[0] : pathname;
  const bare = asked.replace(/\/+$/, '') || '/';
  const path = KNOWN.test(bare) ? bare : '/';
  if (path !== pathname || hash.startsWith('#/')) window.history.replaceState(window.history.state, '', path + search);
}
