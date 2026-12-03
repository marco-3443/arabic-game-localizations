import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/arabic-game-localizations/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        game: resolve(__dirname, 'game.html'),
        methodology: resolve(__dirname, 'methodology.html'),
        suggestions: resolve(__dirname, 'suggestions.html'),
        reports: resolve(__dirname, 'reports.html'),
        tickets: resolve(__dirname, 'tickets.html'),
        auth: resolve(__dirname, 'auth.html'),
        admin: resolve(__dirname, 'admin.html'),
        siteSettings: resolve(__dirname, 'site-settings.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
