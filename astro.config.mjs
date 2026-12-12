import { defineConfig } from 'astro/config';

// Aucun script ni style dans le HTML : permet une politique de securite (CSP) stricte
export default defineConfig({
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
