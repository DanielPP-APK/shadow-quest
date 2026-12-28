import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs: the same build works at a domain root (Cloudflare
  // Pages, Netlify, Vercel) and in a sub-folder (GitHub project pages).
  base: './',
  build: { outDir: 'dist', target: 'es2022' },
});
