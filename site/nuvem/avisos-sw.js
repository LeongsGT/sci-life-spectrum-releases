/* public/avisos-sw.js
 * Item 62: o aviso do PC chegando no celular. O service worker do site (vite-plugin-pwa) carrega este
 * arquivo; ele mostra o aviso que o PC mandou cifrado pelo serviço de push (backend/push/webPush.ts)
 * e, no toque, abre o app (ou traz para a frente a aba que já estava aberta).
 */
self.addEventListener('push', function (evento) {
  var a = {};
  try { a = evento.data ? evento.data.json() : {}; } catch (e) { a = { b: evento.data ? evento.data.text() : '' }; }
  var titulo = String(a.t || 'Sci Life Spectrum');
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: String(a.b || ''),
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    lang: 'pt-BR',
    requireInteraction: !!a.u,
    data: { abrir: a.a || '/' },
  }));
});

self.addEventListener('notificationclick', function (evento) {
  evento.notification.close();
  var destino = new URL((evento.notification.data && evento.notification.data.abrir) || '/', self.location.origin).href;
  evento.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (abertas) {
    for (var i = 0; i < abertas.length; i++) {
      if (new URL(abertas[i].url).origin === self.location.origin && 'focus' in abertas[i]) return abertas[i].focus();
    }
    return self.clients.openWindow ? self.clients.openWindow(destino) : undefined;
  }));
});
