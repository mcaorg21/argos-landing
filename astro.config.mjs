import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { SITE } from './src/config.ts';

export default defineConfig({
  site: SITE.url,
  // o sitemap sai do domínio de src/config.ts; a página 404 não entra
  integrations: [sitemap({ filter: (pagina) => !pagina.includes('/404') })],
  vite: { plugins: [tailwindcss()] },
});
