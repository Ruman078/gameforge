import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { getSiteUrl } from '../scripts/site-url.js';
import { sharedPhaserAssetPath } from '../scripts/phaser-asset.js';

const root = fileURLToPath(new URL('../', import.meta.url));
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  return {
    define: { 'import.meta.env.VITE_SHARED_PHASER_URL': JSON.stringify(sharedPhaserAssetPath) },
    plugins: [react(), {
      name: 'gameforge-site-url',
      transformIndexHtml(html) {
        const siteUrl = getSiteUrl({ ...process.env, ...env });
        return html.replaceAll('__SITE_URL__', siteUrl);
      }
    }],
    envDir: root,
    optimizeDeps: {
      include: [
        'monaco-editor/esm/vs/editor/editor.api.js',
        'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js'
      ]
    },
    server: {
      host: '127.0.0.1',
      fs: { allow: [root] },
      proxy: {
        '/api': 'http://127.0.0.1:' + (env.PORT || 5000),
        '/play': 'http://127.0.0.1:' + (env.PORT || 5000),
        '/sitemap.xml': 'http://127.0.0.1:' + (env.PORT || 5000)
      }
    },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/react-router')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/zustand')) {
              return 'state-vendor';
            }
          }
        }
      }
    }
  };
});
