/**
 * Définit les entrées de compilation des deux interfaces et les relais HTTP et WebSocket du serveur de
 * développement.
 * Liens : client-table/index.html, client-oz/index.html, package.json.
 */
import { defineConfig } from 'vite';
import { resolve } from 'path';

// Multi-page app: table (root), oz (/oz), phone (/play), wiimote (essai, voir docs/pilote-wiimote-decision.md)
export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist/clients',
    rollupOptions: {
      input: {
        admin: resolve(__dirname, 'client-admin/index.html'),
        table:  resolve(__dirname, 'client-table/index.html'),
        oz: resolve(__dirname, 'client-oz/index.html'),
        test: resolve(__dirname, 'client-phone/test.html'),
        spectator: resolve(__dirname, 'client-spectator/index.html'),
        grandPrix: resolve(__dirname, 'client-spectator/grand-prix.html'),
        phone: resolve(__dirname, 'client-phone/index.html'),
        wiimote: resolve(__dirname, 'client-wiimote/index.html'),
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    // Proxy WebSocket and API calls to the game server during dev
    proxy: {
      '/api': { target: 'http://localhost:3000' },
      '/ws': {
        target: 'ws://localhost:3000',
        ws: true,
      },
    },
  },
  resolve: {
    alias: {
      // Shared types can be imported from either client or server code
      '@shared': resolve(__dirname, 'server'),
    },
  },
});
