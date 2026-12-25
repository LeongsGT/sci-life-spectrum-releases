(function () {
  var STORAGE_KEY = 'scilife:vitrine:questoes:v1';
  var LETRAS = ['A', 'B', 'C', 'D'];
  var dataEl = document.getElementById('questoes-dados');
  var listEl = document.getElementById('lista-questoes');
  var buscaEl = document.getElementById('filtro-busca');
  var areaEl = document.getElementById('filtro-area');
  var statResp = document.getElementById('stat-respondidas');
  var statAcer = document.getElementById('stat-acertos');
  var statPct = document.getElementById('stat-aproveitamento');
  var btnReset = document.getElementById('btn-reiniciar');
  if (!dataEl || !listEl) return;

  var questoes = [];
  try {
    questoes = JSON.parse(dataEl.textContent || '[]');
  } catch (e) {
    questoes = [];
  }

  var respostas = {};
  try {
    var salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo) {
      var parsed = JSON.parse(salvo);
      if (parsed && typeof parsed === 'object') respostas = parsed;
    }
  } catch (e) {
    respostas = {};
  }

  function salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(respostas));
    } catch (e) {
      // Modo privado pode bloquear localStorage; segue em memória.
    }
  }

  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function atualizarPlacar() {
    var respondidas = 0;
    var acertos = 0;
    for (var i = 0; i < questoes.length; i++) {
      var q = questoes[i];
      if (Object.prototype.hasOwnProperty.call(respostas, q.id)) {
        respondidas++;
        if (respostas[q.id] === q.correta) acertos++;
      }
    }
    var pct = respondidas > 0 ? Math.round((acertos / respondidas) * 100) : 0;
    if (statResp) statResp.textContent = respondidas + '/' + questoes.length;
    if (statAcer) statAcer.textContent = String(acertos);
    if (statPct) statPct.textContent = pct + '%';
  }

  function atualizarCard(card, q) {
    var escolha = Object.prototype.hasOwnProperty.call(respostas, q.id) ? respostas[q.id] : null;
    var botoes = card.querySelectorAll('.q-opt');
    for (var i = 0; i < botoes.length; i++) {
      var btn = botoes[i];
      var idx = Number(btn.getAttribute('data-idx'));
      btn.classList.remove('is-correct', 'is-wrong');
      if (escolha !== null) {
        btn.disabled = true;
        if (idx === q.correta) btn.classList.add('is-correct');
        else if (idx === escolha) btn.classList.add('is-wrong');
        btn.setAttribute('aria-pressed', idx === escolha ? 'true' : 'false');
      } else {
        btn.disabled = false;
        btn.setAttribute('aria-pressed', 'false');
      }
    }
    var fb = card.querySelector('.q-feedback');
    var st = card.querySelector('.q-status');
    if (fb && st) {
      if (escolha === null) {
        fb.hidden = true;
      } else {
        fb.hidden = false;
        var acertou = escolha === q.correta;
        st.className = 'q-status ' + (acertou ? 'is-ok' : 'is-err');
        st.textContent = acertou
          ? 'Resposta correta (' + LETRAS[q.correta] + ')'
          : 'Resposta incorreta — gabarito: ' + LETRAS[q.correta];
      }
    }
  }

  function aplicarFiltros() {
    var termo = normalizar(buscaEl ? buscaEl.value.trim() : '');
    var area = areaEl ? areaEl.value : '';
    var cards = listEl.querySelectorAll('.q-card');
    var visiveis = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var cArea = card.getAttribute('data-area') || '';
      var texto = normalizar(card.textContent || '');
      var okArea = !area || cArea === area;
      var okBusca = !termo || texto.indexOf(termo) >= 0;
      card.hidden = !(okArea && okBusca);
      if (!card.hidden) visiveis++;
    }
    var vazio = document.getElementById('questoes-vazio');
    if (vazio) vazio.hidden = visiveis > 0;
  }

  var mapa = {};
  for (var i = 0; i < questoes.length; i++) {
    mapa[questoes[i].id] = questoes[i];
  }

  listEl.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!target || !target.closest) return;
    var btn = target.closest('.q-opt');
    if (!btn || btn.disabled) return;
    var card = btn.closest('.q-card');
    if (!card) return;
    var qid = card.getAttribute('data-qid');
    var idx = Number(btn.getAttribute('data-idx'));
    var q = mapa[qid];
    if (!q || isNaN(idx)) return;
    respostas[qid] = idx;
    salvar();
    atualizarCard(card, q);
    atualizarPlacar();
  });

  if (buscaEl) buscaEl.addEventListener('input', aplicarFiltros);
  if (areaEl) areaEl.addEventListener('change', aplicarFiltros);

  if (btnReset) {
    btnReset.addEventListener('click', function () {
      respostas = {};
      salvar();
      var cards = listEl.querySelectorAll('.q-card');
      for (var i = 0; i < cards.length; i++) {
        var qid = cards[i].getAttribute('data-qid');
        if (mapa[qid]) atualizarCard(cards[i], mapa[qid]);
      }
      atualizarPlacar();
    });
  }

  var iniciais = listEl.querySelectorAll('.q-card');
  for (var j = 0; j < iniciais.length; j++) {
    var qid = iniciais[j].getAttribute('data-qid');
    if (mapa[qid]) atualizarCard(iniciais[j], mapa[qid]);
  }
  atualizarPlacar();
  aplicarFiltros();
})();
