import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: false,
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
