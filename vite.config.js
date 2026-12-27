import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const VERSAO = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

// Um app só: web (celular e computador), instalável como PWA,
// e o mesmo build carregado pela casca Electron do Windows (pasta electron/).
export default defineConfig(({ mode }) => ({
  base: './',
  define: { __VERSAO__: JSON.stringify(VERSAO) },
  server: { port: 5200, strictPort: true },
  preview: { port: 5201, strictPort: true },
  // Mapas do código só no build de teste: em produção eles publicavam o código-fonte inteiro (~5 MB) no site (auditoria 15/12/2026)
  build: { target: 'es2022', sourcemap: mode !== 'production' },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'LottoAnalytics',
        short_name: 'LottoAnalytics',
        description: 'Bolões, resultados e análises das loterias.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#fbfaf7',
        theme_color: '#272e3e',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webp}'],
        globIgnores: ['regras-funcionamento.html', 'itcmd-rateio-de-premios.html', 'player.html', 'regras-img/**'], // documentos legais: abrem do site, não do cache de instalação
        // Fonte de ícones reduzida aos usados (scripts/icones.mjs): tudo cabe no cache offline.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        // Manuais (e outras páginas estáticas do site) NÃO são o app: sem isto o service worker entregava o index.html do app
        // no endereço do manual e a tela ficava em branco no celular/navegador que já tinha o app (achado em 12/12/2026).
        navigateFallbackDenylist: [/\/manual\//, /\/manual\.html$/, /\/manual-img\//, /\/regras-funcionamento\.html$/, /\/itcmd-rateio-de-premios\.html$/, /\/player\.html$/, /\/regras-img\//, /\/ponte\//],
        importScripts: ['push-sw.js'], // notificações push (igual ao sw.js do celular)
        runtimeCaching: []
      }
    })
  ]
}));
