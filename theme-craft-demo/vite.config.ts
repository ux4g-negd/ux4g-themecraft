import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'path';
import { mkdirSync, copyFileSync } from 'fs';

// Plugin builds write the full app, inlined into one file, as the plugin's ui.html:
//  • mode "plugin"      → ../dist/ui.html          (the plugin to publish)
//  • mode "localplugin" → ../local-plugin/ui.html  (a copy for testing in Figma)
// Nothing is hosted: the plugin carries its own screen.
const OUTPUT_DIR: Record<string, string> = {
  plugin: resolve(__dirname, '..', 'dist'),
  localplugin: resolve(__dirname, '..', 'local-plugin')
};

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Inline all JS + CSS into a single ui.html (required by Figma)
    OUTPUT_DIR[mode] && viteSingleFile(),
    OUTPUT_DIR[mode] && {
      name: 'figma-output',
      closeBundle() {
        mkdirSync(OUTPUT_DIR[mode], { recursive: true });
        copyFileSync(resolve(__dirname, 'dist', 'index.html'), resolve(OUTPUT_DIR[mode], 'ui.html'));
      }
    }
  ].filter(Boolean),
  build: OUTPUT_DIR[mode]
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
