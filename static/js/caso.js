/* Ficha do caso. Recebe window.__CASO__ da Function /caso/:codigo. */
(function () {
  var EV = {
    reportado: "Reportado",
    notificado: "Notificado à autoridade",
    resposta: "Resposta da autoridade",
    indicacao: "Indicação na Câmara",
    acao: "Ação da prefeitura",
    resolvido: "Resolvido",
    reincidencia: "Reincidência"
  };

  function fotoUrl(f) { return "/api/mapa/fotos/" + f.id; }

  function statusStamp(s, big) {
    var st = MC.status(s);
    return '<span class="stamp ' + (big ? st.bg : st.st) + '"' + (big ? ' style="font-size:12px"' : "") + '>' + st.l + '</span>';
  }

  function timelineItens(d) {
    var p = d.problema;
    var itens = [];
    if (d.eventos && d.eventos.length) {
      d.eventos.forEach(function (e) {
        var extra = "";
        if (e.oficio_protocolo) extra = ' · ' + MC.esc(e.oficio_protocolo);
        if (e.fonte_url) extra += ' · <a class="ref" href="' + MC.esc(e.fonte_url) + '" target="_blank" rel="noopener">fonte ↗</a>';
        itens.push({
          t: EV[e.tipo] || e.tipo,
          d: MC.fmtData(e.data) + extra,
          txt: e.descricao || "",
          ok: e.tipo === "resolvido" || e.tipo === "resposta"
        });
      });
      return itens;
    }
    itens.push({
      t: "Reportado", d: MC.fmtData(p.data_relato),
      txt: "Relato aberto com foto e localização." + (p.afeta ? " Impacto informado: " + MC.esc(p.afeta) + "." : ""),
      ok: true
    });
    if (d.oficios && d.oficios.length) {
      var o = d.oficios[0];
      itens.push({
        t: "Notificado à autoridade",
        d: MC.fmtData(o.data_envio) + " · " + MC.esc(o.orgao) + " · " + MC.esc(o.protocolo),
        txt: 'Ofício enviado. <a class="ref" href="/prefeitura/">Acompanhar prazo →</a>'
      });
    } else {
      itens.push({ t: "Notificado à autoridade", d: "Ainda não notificado", txt: "Quando for enviado, o ofício e o protocolo aparecem aqui." });
    }
    if (d.indicacoes && d.indicacoes.length) {
      var ind = d.indicacoes[0];
      itens.push({
        t: "Indicação na Câmara",
        d: (ind.vereador ? MC.esc(ind.vereador) + " · " : "") + MC.esc(ind.tipo) + " nº " + MC.esc(ind.numero) + "/" + MC.esc(ind.ano),
        txt: 'Pedido ao Executivo. A indicação não mostra, sozinha, se o problema foi atendido. <a class="ref" href="' + MC.leisUrl(ind.slug) + '" target="_blank" rel="noopener">Ler no site de leis ↗</a>'
      });
    } else {
      itens.push({ t: "Indicação na Câmara", d: "Sem indicação vinculada", txt: "Se houver indicação sobre o tema, ela será vinculada a este caso." });
    }
    if (p.status === "resolvido") {
      itens.push({ t: "Resolvido", d: p.data_resolucao ? MC.fmtData(p.data_resolucao) : "Verificado pela comunidade", txt: "Foto do depois registrada e verificada.", ok: true });
    } else {
      itens.push({ t: "Resolvido", d: "Pendente", txt: "Só é marcado como resolvido com foto comprobatória." });
    }
    return itens;
  }

  function blocoIndicacoes(d) {
    if (!d.indicacoes || !d.indicacoes.length) return "";
    return '<div class="note-box"><b>Indicações na Câmara</b>' + d.indicacoes.map(function (i) {
      return '<p><strong>' + MC.esc(i.tipo) + ' nº ' + MC.esc(i.numero) + '/' + MC.esc(i.ano) + '</strong>' +
        (i.vereador ? ' · ' + MC.esc(i.vereador) : "") +
        '.<br>' + MC.esc(i.ementa || "") +
        '<br><a class="ref" href="' + MC.leisUrl(i.slug) + '" target="_blank" rel="noopener">Ler a indicação no site de leis ↗</a></p>';
    }).join("") + '</div>';
  }

  function blocoOficios(d) {
    if (!d.oficios || !d.oficios.length) return "";
    return '<div class="note-box"><b>Ofícios enviados</b>' + d.oficios.map(function (o) {
      var e = MC.estadoOficio(o);
      return '<p><strong>' + MC.esc(o.protocolo) + '</strong> · ' + MC.esc(o.orgao) +
        '<br>Enviado em ' + MC.fmtData(o.data_envio) + ' · prazo de ' + o.prazo_dias + ' dias' +
        '<br><span style="color:' + e.color + ';font-weight:600">' + e.label + '</span>' +
        (o.resposta_data ? ' em ' + MC.fmtData(o.resposta_data) : "") + '</p>';
    }).join("") + '</div>';
  }

  function blocoAcoes(d) {
    if (!d.acoes || !d.acoes.length) return "";
    return '<div class="note-box"><b>O que a prefeitura está fazendo</b>' + d.acoes.map(function (a) {
      var opin = (d.opinioes || []).filter(function (o) { return o.acao_id === a.id; });
      return '<p><strong>' + MC.esc(a.titulo) + '</strong> · ' + MC.esc(a.status) + ' · ' + MC.fmtData(a.data) +
        '<br>' + MC.esc(a.fato || "") +
        (a.versao_prefeitura ? '<br><em>Versão da prefeitura:</em> ' + MC.esc(a.versao_prefeitura) : "") +
        (a.proximos_passos ? '<br><em>Próximos passos:</em> ' + MC.esc(a.proximos_passos) : "") +
        (opin.length ? '<br><em>Opiniões de moradores:</em> ' + opin.map(function (o) { return MC.esc(o.texto); }).join(" ") : '<br><em>Nenhuma opinião registrada até agora.</em>') +
        '</p>';
    }).join("") + '</div>';
  }

  function blocoOpinioes(d) {
    var soltas = (d.opinioes || []).filter(function (o) { return !o.acao_id; });
    if (!soltas.length) return "";
    return '<div class="note-box"><b>Opiniões de moradores</b>' + soltas.map(function (o) {
      return '<p>' + MC.esc(o.texto) + (o.data ? ' <span style="color:var(--mute);font-size:12px">(' + MC.fmtData(o.data) + ')</span>' : '') +
        (o.fonte_url ? ' <a class="ref" href="' + MC.esc(o.fonte_url) + '" target="_blank" rel="noopener">fonte ↗</a>' : '') + '</p>';
    }).join("") + '</div>';
  }

  function render(d) {
    var p = d.problema;
    var st = MC.status(p.status);
    var fotos = d.fotos || [];
    var primeira = fotos[0];
    var mainFoto = primeira
      ? '<div class="photo"><img src="' + fotoUrl(primeira) + '" alt="Foto do caso ' + MC.esc(p.codigo) + '"></div>'
      : '<div class="photo">' + MC.catEmoji(p.categoria) + '</div>';
    var caption = primeira
      ? "Foto registrada em " + MC.fmtData(primeira.data_foto || p.data_relato) + ". Localização: " + MC.esc(p.bairro) + "."
      : "Sem foto registrada para este caso.";
    var galeria = fotos.length > 1
      ? '<div class="gallery">' + fotos.slice(1).map(function (f) {
          return '<figure><img src="' + fotoUrl(f) + '" alt=""><figcaption>' + MC.esc(f.tipo) + ' · ' + MC.fmtData(f.data_foto || "") + '</figcaption></figure>';
        }).join("") + '</div>'
      : "";

    var itens = timelineItens(d);
    var facts = '<dl class="facts">' +
      '<dt>Afeta</dt><dd>' + MC.esc(p.afeta || "Não informado") + '</dd>' +
      '<dt>Relatado</dt><dd>' + MC.fmtData(p.data_relato) + '</dd>' +
      '<dt>Categoria</dt><dd>' + MC.esc(p.categoria) + '</dd>' +
      '<dt>Bairro</dt><dd>' + MC.esc(p.bairro) + '</dd>' +
      '<dt>Apoios</dt><dd>' + (p.apoios || 0) + ' ' + ((p.apoios === 1) ? "pessoa relatou" : "pessoas relataram") + ' o mesmo problema</dd>' +
      (p.status === "resolvido" && p.data_resolucao ? '<dt>Resolvido em</dt><dd>' + MC.fmtData(p.data_resolucao) + '</dd>' : "") +
      '</dl>';

    var share = '<div class="acts">' +
      '<button class="btn sm" type="button" data-share="wa">Compartilhar no WhatsApp</button>' +
      '<button class="btn line sm" type="button" data-share="copy">Copiar link</button>' +
      '<button class="btn line sm" type="button" data-share="native">Compartilhar…</button>' +
      '</div>';

    return '<div class="detail">' +
      '<div>' + mainFoto +
      '<p class="caption">' + caption + '</p>' +
      '<div class="case-map" id="mapa-caso"></div>' +
      galeria + share +
      '</div>' +
      '<div>' +
      '<div class="kicker-line">Caso ' + MC.esc(p.codigo) + ' · ' + MC.esc(p.categoria) + ' · ' + MC.esc(p.bairro) + '</div>' +
      '<h1>' + MC.esc(p.titulo) + '</h1>' +
      '<p class="lede">' + MC.esc(p.descricao || "") + '</p>' +
      statusStamp(p.status, true) +
      facts +
      blocoOficios(d) + blocoIndicacoes(d) + blocoAcoes(d) + blocoOpinioes(d) +
      '<h3 style="font:700 22px var(--serif);margin:20px 0 12px">Linha do tempo</h3>' +
      '<ol class="timeline">' + itens.map(function (i, n) {
        return '<li><div class="node ' + (i.ok ? "ok" : "") + '">' + (i.ok ? "✓" : (n + 1)) + '</div><div><b>' + MC.esc(i.t) + '</b>' +
          '<div class="d">' + i.d + '</div><p>' + i.txt + '</p></div></li>';
      }).join("") + '</ol>' +
      '</div></div>';
  }

  function montar(d) {
    var root = document.getElementById("caso-root");
    if (!root) return;
    root.innerHTML = render(d);
    var url = location.href;
    var texto = d.problema.titulo + " — " + MC.status(d.problema.status).l + " · Mapa Cidadão Pinheiro";
    var mapEl = document.getElementById("mapa-caso");
    if (mapEl && typeof d.problema.latitude === "number" && typeof d.problema.longitude === "number") {
      var m = MC.criarMapa(mapEl, { interativo: false, zoom: 16 });
      if (m) m.ponto(d.problema.latitude, d.problema.longitude, d.problema.titulo);
    }
    var wa = root.querySelector('[data-share="wa"]');
    if (wa) wa.addEventListener("click", function () { MC.shareWhatsApp(url, texto); });
    var cp = root.querySelector('[data-share="copy"]');
    if (cp) cp.addEventListener("click", function () {
      var orig = cp.textContent;
      MC.copiar(url).then(function () {
        cp.textContent = "Link copiado";
        setTimeout(function () { cp.textContent = orig; }, 1800);
      });
    });
    var nat = root.querySelector('[data-share="native"]');
    if (nat) nat.addEventListener("click", function () { MC.compartilhar(url, texto); });
    MC.setRodapeData(d.problema.data_relato);
  }

  function iniciar() {
    if (window.__CASO__ && window.__CASO__.problema) {
      montar(window.__CASO__);
      return;
    }
    var m = location.pathname.match(/\/caso\/([^\/]+)/);
    if (!m) return;
    MC.getJSON("/api/mapa/problemas/" + encodeURIComponent(m[1])).then(montar).catch(function () {
      var root = document.getElementById("caso-root");
      if (root) root.innerHTML = '<p class="empty">Não foi possível carregar este caso.</p>';
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
