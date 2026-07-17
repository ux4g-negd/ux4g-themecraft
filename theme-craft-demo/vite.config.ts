import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'path';
import { mkdirSync, copyFileSync, existsSync, writeFileSync } from 'fs';

// Plugin build outputs:
//  • gh-pages/index.html  — the FULL inlined app, to upload to the https host.
//  • ../dist/ui.html      — a tiny STUB (manifest target) that redirects the
//    plugin frame to the hosted app. Serving the UI from https makes the plugin
//    frame a SECURE CONTEXT (its only ancestor is figma.com), so the Web
//    EyeDropper works in-plugin. (Inline srcdoc UI is a non-secure null origin.)
const PLUGIN_DIST = resolve(__dirname, '..', 'dist');
const HOSTED_UI_URL = 'https://akarshanchauhan.github.io/ux4g-themecraft-2.0/';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Inline all JS + CSS into a single ui.html (required by Figma)
    mode === 'plugin' && viteSingleFile(),
    // After build: emit the hosted app + the redirect stub.
    mode === 'plugin' && {
      name: 'figma-output',
      closeBundle() {
        if (!existsSync(PLUGIN_DIST)) mkdirSync(PLUGIN_DIST, { recursive: true });
        const built = resolve(__dirname, 'dist', 'index.html');

        // 1. Full inlined app → gh-pages/index.html (upload this to GitHub Pages).
        const hostedDir = resolve(__dirname, 'gh-pages');
        if (!existsSync(hostedDir)) mkdirSync(hostedDir, { recursive: true });
        if (existsSync(built)) copyFileSync(built, resolve(hostedDir, 'index.html'));

        // 2. Local stub (manifest target) → redirects the plugin frame to the
        //    hosted app. The ?v= is computed at RUNTIME (Date.now() in the stub),
        //    so every plugin open fetches fresh and never serves a stale UI from
        //    GitHub Pages' 10-min cache — no reimport needed after a redeploy.
        //    A connectivity pre-check keeps this script alive so we can show a
        //    friendly offline message instead of a blank frame if the host is
        //    unreachable (Figma review: notify users when functionality is offline).
        const stub =
          '<!doctype html><html><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width, initial-scale=1">' +
          '<style>html,body{margin:0;height:100%;background:transparent;' +
          'font-family:Inter,-apple-system,system-ui,sans-serif}' +
          '#m{display:flex;align-items:center;justify-content:center;height:100%;' +
          'box-sizing:border-box;padding:24px;text-align:center;font-size:12px;' +
          'line-height:1.55;color:var(--figma-color-text,#333333)}</style></head>' +
          '<body><div id="m">Loading Theme Craft…</div><script>' +
          '(function(){var url=' + JSON.stringify(HOSTED_UI_URL + '?v=') + '+Date.now();var done=false;' +
          'function offline(){if(done)return;done=true;document.getElementById("m").innerHTML=' +
          '"Theme Craft couldn\\u2019t connect.<br><br>It needs an internet connection to load.' +
          ' Please reconnect and reopen the plugin.";}' +
          'var t=setTimeout(offline,10000);' +
          'fetch(url,{mode:"no-cors",cache:"no-store"}).then(function(){if(done)return;done=true;' +
          'clearTimeout(t);location.replace(url);}).catch(function(){clearTimeout(t);offline();});})();' +
          '</script></body></html>';
        writeFileSync(resolve(PLUGIN_DIST, 'ui.html'), stub);
      }
    }
  ].filter(Boolean),
  build: mode === 'plugin'
    ? {
        outDir: 'dist',
        emptyOutDir: true,
        cssCodeSplit: false,
        assetsInlineLimit: 100000000,
        chunkSizeWarningLimit: 100000000,
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
            manualChunks: undefined
          }
        }
      }
    : undefined,
  server: { port: 5173, open: true }
}));
