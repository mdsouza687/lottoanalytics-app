// Notificações push dentro do service worker gerado pelo Workbox (importScripts em vite.config.js).
// Mesmo comportamento do sw.js do celular 6.2.1: título/corpo vindos da função enviar-push, ícone colorido e a
// silhueta monocromática como badge (o Android exige), ambos baixados antes para não depender da rede na entrega.
// Mesmos nomes de arquivo do celular (icon-512-v2 / icon-badge-mono-v3): com cache longo, trocar a arte = nome novo.
var ICONE = 'icons/icon-512-v2.png';
var BADGE = 'icons/icon-badge-mono-v3.png';
function aquecerIcones() { return Promise.all([fetch(ICONE), fetch(BADGE)]).catch(function () {}); }
self.addEventListener('install', function (event) { event.waitUntil(aquecerIcones()); });
self.addEventListener('activate', function (event) { event.waitUntil(aquecerIcones()); });

self.addEventListener('push', function (event) {
  var dados = {};
  try { dados = event.data ? event.data.json() : {}; } catch (e) { /* corpo vazio */ }
  event.waitUntil(self.registration.showNotification(dados.titulo || 'LottoAnalytics', { body: dados.corpo || '', icon: ICONE, badge: BADGE }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (lista) {
    for (var i = 0; i < lista.length; i++) { if ('focus' in lista[i]) return lista[i].focus(); }
    if (self.clients.openWindow) return self.clients.openWindow(self.registration.scope);
  }));
});
