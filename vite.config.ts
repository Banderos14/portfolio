import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// The site's own address (no trailing slash). The same one is in src/data/content.ts, as SITE.
// It fills __SITE_URL__ in index.html and is written into robots.txt and sitemap.xml at build time.
const SITE_URL = 'https://antonshyshenko.com';

function siteFiles(): Plugin {
  return {
    name: 'site-files',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n</urlset>\n`,
      });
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
