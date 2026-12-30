import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { projects } from './src/data/projects';
import { llmsTxt, picturesOf, plainPage, schemaFor } from './src/seo/plainPages';

// The site's own address (no trailing slash). The same one is in src/data/content.ts, as SITE.
// It fills __SITE_URL__ in index.html and is written into robots.txt and sitemap.xml at build time.
const SITE_URL = 'https://antonshyshenko.com';

/** The pages beside the front one: address, name of the tab, a line for search engines and for whoever is sent the link, and its picture. */
const PAGES = [
  { path: '/works', title: 'Work', line: 'All projects of Anton Shyshenko: each one is the working site, to be scrolled and pressed right there.' },
  { path: '/wish', title: 'Make a wish for your day', line: 'Pick a fruit and a few stickers, and get a can of juice with a wish for your day.' },
  { path: '/terms', title: 'Privacy and Terms', line: 'What this site does with your data, and the terms of using it.' },
  ...projects.map((p) => ({ path: `/works/${p.slug}`, title: p.title, line: p.short, image: p.image })),
];
const plain = (words: string) => words.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function siteFiles(): Plugin {
  let out = 'dist';
  return {
    name: 'site-files',
    configResolved: (config) => void (out = config.build.outDir),
    // The server only knows files: each address gets one of its own, the same page under its own name. Any other address gets 404.html,
    // which leads to the front page (src/address.ts).
    closeBundle() {
      const bare = readFileSync(join(out, 'index.html'), 'utf8');
      // the words and the facts of a page, for those who do not run its script (src/seo/plainPages.ts)
      const fill = (html: string, path: string, title: string, line: string) => {
        for (const mark of ['<!--schema-->', '<!--plain-->']) if (!html.includes(mark)) throw new Error(`index.html has changed: ${mark} is not in it`);
        return html.replace('<!--schema-->', () => schemaFor(path, title, line)).replace('<!--plain-->', () => plainPage(path, title, line));
      };
      const ofFront = (tag: RegExp) => bare.match(tag)?.[1] ?? '';
      const front = fill(bare, '/', ofFront(/<title>([^<]*)<\/title>/), ofFront(/<meta\s+name="description"\s+content="([^"]*)"/));
      const put = (file: string, html: string) => {
        mkdirSync(dirname(join(out, file)), { recursive: true });
        writeFileSync(join(out, file), html);
      };
      for (const { path, title, line, image } of PAGES as Array<(typeof PAGES)[number] & { image?: string }>) {
        const name = plain(`${title} · Anton Shyshenko`);
        const set = (html: string, tag: RegExp, value: string) => {
          if (!tag.test(html)) throw new Error(`index.html has changed: ${tag} is not in it`);
          return html.replace(tag, (_, before: string, after: string) => before + value + after);
        };
        let html = set(bare, /(<title>)[^<]*(<\/title>)/, name);
        html = set(html, /(<link rel="canonical" href=")[^"]*(")/, SITE_URL + path);
        html = set(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, plain(line));
        for (const kind of ['property="og:', 'name="twitter:']) {
          html = set(html, new RegExp(`(<meta ${kind}title" content=")[^"]*(")`), name);
          html = set(html, new RegExp(`(<meta ${kind}description" content=")[^"]*(")`), plain(line));
          if (image) html = set(html, new RegExp(`(<meta ${kind}image" content=")[^"]*(")`), SITE_URL + image);
        }
        html = set(html, /(<meta property="og:url" content=")[^"]*(")/, SITE_URL + path);
        if (image) html = set(html, /(<meta property="og:image:alt" content=")[^"]*(")/, name);
        put(`${path.slice(1)}.html`, fill(html, path, title, line));
      }
      put('index.html', front);
      put('404.html', front);
    },
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${['/', ...PAGES.map((p) => p.path)]
          .map((path) => `  <url><loc>${SITE_URL}${path}</loc>${picturesOf(path).map((src) => `<image:image><image:loc>${SITE_URL}${src}</image:loc></image:image>`).join('')}</url>\n`)
          .join('')}</urlset>\n`,
      });
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt() });
    },
  };
}

// An open project shows these sites live and presses their switches, so they must be on the same host as this one (data/live.ts).
// Once published they lie beside it (.github/workflows/deploy.yml); while developing they are fetched through this server.
const neighbours = { '^/(react_phone-catalog|nice-cafe-landing|Coffee-shop|layout_landing-page|js_2048_game)/': { target: 'https://banderos14.github.io', changeOrigin: true } };

export default defineConfig({
  server: { proxy: neighbours },
  preview: { proxy: neighbours },
  plugins: [react(), siteFiles()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
