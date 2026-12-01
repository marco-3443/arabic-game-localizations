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
        methodology: resolve(__dirname, 'methodology.html'),
        suggestions: resolve(__dirname, 'suggestions.html'),
        game: resolve(__dirname, 'game.html'),
        auth: resolve(__dirname, 'auth.html'),
        reports: resolve(__dirname, 'reports.html'),
        tickets: resolve(__dirname, 'tickets.html'),
        admin: resolve(__dirname, 'admin.html'),
        profile: resolve(__dirname, 'profile.html'),
        profileAdmin: resolve(__dirname, 'profile-admin.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
