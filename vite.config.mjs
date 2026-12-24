import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { GAME_SECTION_FILES } from './src/game/sections/manifest.mjs';

const virtualRuntimeId = 'virtual:juragan-kos-runtime';
const resolvedRuntimeId = `\0${virtualRuntimeId}`;

function orderedGameSections() {
  return {
    name: 'juragan-kos-ordered-game-sections',
    resolveId(id) {
      return id === virtualRuntimeId ? resolvedRuntimeId : null;
    },
    load(id) {
      if (id !== resolvedRuntimeId) return null;
      return GAME_SECTION_FILES.map((relativePath) => {
        const filePath = path.resolve(process.cwd(), relativePath);
        this.addWatchFile(filePath);
        return readFileSync(filePath, 'utf8');
      }).join('\n\n');
    }
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [orderedGameSections()],
  server: {
    port: 1001,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'https://juragan-kos-hazel.vercel.app',
        changeOrigin: true,
        secure: true,
        cookieDomainRewrite: ''
      }
    }
  },
  build: {
    outDir: 'www',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      external: ['three', /^three\/addons\//]
    }
  }
});
