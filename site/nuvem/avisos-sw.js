/* public/avisos-sw.js
 * Item 62: o aviso do PC chegando no celular. O service worker do site (vite-plugin-pwa) carrega este
 * arquivo; ele mostra o aviso que o PC mandou cifrado pelo serviço de push (backend/push/webPush.ts)
 * e, no toque, abre o app (ou traz para a frente a aba que já estava aberta).
 */
self.addEventListener('push', function (evento) {
  var a = {};
  try { a = evento.data ? evento.data.json() : {}; } catch (e) { a = { b: evento.data ? evento.data.text() : '' }; }
  var titulo = String(a.t || 'Sci Life Spectrum');
  var grupo = String(a.g || '');
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: String(a.b || ''),
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    lang: 'pt-BR',
    requireInteraction: !!a.u,
    // Item 409 (Depois dos 200): cada tipo de aviso vibra de um jeito, para saber o que é sem olhar.
    // O aviso novo do mesmo tipo substitui o anterior (tag), e só o urgente vibra de novo.
    vibrate: a.s ? [] : a.u ? VIBRACAO_URGENTE : (VIBRACAO_DO_GRUPO[grupo] || VIBRACAO_PADRAO),
    // Item 425: no plantão, o que não é urgente chega calado (sem som nem vibração)
    silent: !!a.s,
    tag: grupo ? 'scilife-' + grupo : undefined,
    renotify: !!(grupo && a.u),
    data: { abrir: a.a || '/' },
    // Item 67 (Depois dos 200): o aviso dos cards já traz o botão de revisar (e o de deixar para depois)
    actions: /ir=questions/.test(String(a.a || '')) ? [{ action: 'revisar', title: 'Revisar agora' }, { action: 'depois', title: 'Depois' }] : [],
  }));
});

/* Os padrões de vibração (milissegundos: vibra, pausa, vibra…). Conferidos em tests/avisosDoCelular. */
var VIBRACAO_PADRAO = [120];
var VIBRACAO_URGENTE = [400, 150, 400, 150, 400];
var VIBRACAO_DO_GRUPO = {
  plantao: [300, 120, 300, 120, 300],
  passagem: [300, 120, 300],
  medicacao: [200, 100, 200, 100, 200],
  admissao: [250, 100, 250],
  alta: [250, 100, 250],
  queixa: [150, 80, 150],
  tarefas: [80, 60, 80],
  rotina: [80],
  conteudo: [60],
};

/*
 * Item 405 (Depois dos 200): "Compartilhar" de outro app (texto, link ou PDF) vem para cá. O manifesto
 * (vite.config.ts, share_target) manda um POST para ./compartilhar; os arquivos ficam no Cache Storage
 * até a tela pegá-los, e a tela abre com ?compartilhado=1 e o texto na URL.
 */
var CAIXA_DO_COMPARTILHADO = 'scilife-compartilhado';
self.addEventListener('fetch', function (evento) {
  var url = new URL(evento.request.url);
  if (evento.request.method !== 'POST' || url.origin !== self.location.origin || !/\/compartilhar$/.test(url.pathname)) return;
  evento.respondWith((async function () {
    var dados = await evento.request.formData();
    var q = new URLSearchParams({ compartilhado: '1' });
    ['titulo', 'texto', 'url'].forEach(function (k) { var v = dados.get(k); if (v) q.set(k, String(v).slice(0, 2000)); });
    var arquivos = dados.getAll('arquivos').filter(function (f) { return f && typeof f === 'object' && f.size > 0 && f.size <= 25 * 1024 * 1024; }).slice(0, 5);
    if (arquivos.length) {
      var caixa = await caches.open(CAIXA_DO_COMPARTILHADO);
      for (var i = 0; i < arquivos.length; i++) {
        await caixa.put('/compartilhado/' + i, new Response(arquivos[i], { headers: { 'content-type': arquivos[i].type || 'application/octet-stream', 'x-nome': encodeURIComponent(arquivos[i].name || ('arquivo-' + (i + 1))) } }));
      }
      q.set('arquivos', String(arquivos.length));
    }
    var base = url.pathname.replace(/compartilhar$/, '');
    return Response.redirect(base + '?' + q.toString(), 303);
  })());
});

self.addEventListener('notificationclick', function (evento) {
  evento.notification.close();
  if (evento.action === 'depois') return;
  var destino = new URL((evento.notification.data && evento.notification.data.abrir) || '/', self.location.origin).href;
  evento.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (abertas) {
    for (var i = 0; i < abertas.length; i++) {
      if (new URL(abertas[i].url).origin === self.location.origin && 'focus' in abertas[i]) return abertas[i].focus();
    }
    return self.clients.openWindow ? self.clients.openWindow(destino) : undefined;
  }));
});
