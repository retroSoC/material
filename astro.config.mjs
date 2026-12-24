import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  srcDir: './site/src',
  publicDir: './site/public',
  base: process.env.SITE_BASE || '/',
  trailingSlash: 'always',
  integrations: [react()],
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1' },
});
