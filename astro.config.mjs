import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Yayına çıkınca tek yerden güncellenir: .env içindeki SITE_URL
// veya panel > Ayarlar > Site adresi.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: true, port: Number(process.env.PORT || 4321) },
  security: { checkOrigin: false },
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'auto' },
  vite: {
    ssr: { external: ['sharp', 'node:sqlite'] },
  },
});
