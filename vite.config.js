import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs: the same build works at a domain root (Cloudflare
  // Pages, Netlify, Vercel) and in a sub-folder (GitHub project pages).
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2022',
    // index.html is the online game; classic.html keeps the original two levels.
    rolldownOptions: { input: ['index.html', 'classic.html'] },
  },
  // `npm run online` serves the world here, so `npm run dev` can use it too.
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } } },
});
