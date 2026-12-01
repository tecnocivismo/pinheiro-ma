/* Página da Prefeitura. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var oficios = [];
  var acoes = [];
  var filtroAcao = "";

  function renderOficios() {
    $("of-status").textContent = oficios.length ? oficios.length + " ofícios registrados" : "Nenhum ofício registrado ainda.";
    if (!oficios.length) {
      $("oficios").innerHTML = '<p class="empty">Ainda não há ofícios publicados.</p>';
      return;
    }
    $("oficios").innerHTML = oficios.map(function (o) {
      var e = MC.estadoOficio(o);
      var prob = o.codigo
        ? '<p style="margin:6px 0 0;font-size:15px">Sobre: <a href="' + MC.casoUrl(o.codigo) + '" style="font-family:var(--serif)">' + MC.esc(o.titulo) + '</a></p>'
        : "";
      return '<div class="ofi">' +
        '<div class="days" style="color:' + e.color + '">' + o.dias + '<small>dias desde o envio</small></div>' +
        '<div><h4>' + MC.esc(o.orgao) + '</h4>' +
        '<div class="meta">' + MC.esc(o.protocolo) + ' · enviado em ' + MC.fmtData(o.data_envio) + ' · prazo de ' + o.prazo_dias + ' dias</div>' +
        prob + '</div>' +
        '<span class="stamp" style="color:' + e.color + ';border-color:' + e.color + ';font-size:11px">' + e.label + '</span>' +
        '</div>';
    }).join("");
  }

  function classesAcao(st) {
    if (st === "concluida") return "st-resolvido";
    if (st === "andamento") return "st-notif";
    return "st-cam";
  }

  function ehComunicado(a) {
    return (a.fonte_nome || "").indexOf("comunicado; não verificado") !== -1;
  }

  function labelAcao(a) {
    if (ehComunicado(a)) return "Comunicado do prefeito";
    var st = a.status;
    return st === "concluida" ? "Concluída" : st === "andamento" ? "Em andamento" : "Anunciada";
  }

  function renderAcoes() {
    var lista = acoes.filter(function (a) {
      if (filtroAcao === "comunicado") return ehComunicado(a);
      return !filtroAcao || (!ehComunicado(a) && a.status === filtroAcao);
    });
    if (!lista.length) {
      $("acoes-lista").innerHTML = '<p class="empty">Nenhuma ação registrada com esse filtro.</p>';
      return;
    }
    $("acoes-lista").innerHTML = lista.map(function (a) {
      var cor = classesAcao(a.status);
      var caso = a.problema_codigo
        ? '<a class="ref" href="' + MC.casoUrl(a.problema_codigo) + '">Caso ' + MC.esc(a.problema_codigo) + ' ↗</a>'
        : "Sem caso relacionado";
      var opin = (a.opinioes || []).length
        ? a.opinioes.map(function (o) {
            return MC.esc(o.texto) + (o.data ? ' <span style="color:var(--mute);font-size:12px">(' + MC.fmtData(o.data) + ')</span>' : "");
          }).join(" ")
        : "Nenhuma opinião registrada até agora.";
      var comunicado = ehComunicado(a);
      var rotuloFato = comunicado ? "Comunicado:" : "Fato:";
      var fonte = a.fonte_url
        ? comunicado
          ? '<p class="acao-fonte">Fonte: comunicado publicado no site pessoal do prefeito · <a href="' + MC.esc(a.fonte_url) + '" target="_blank" rel="noopener">ver publicação original ↗</a></p>'
          : '<a class="ref" href="' + MC.esc(a.fonte_url) + '" target="_blank" rel="noopener">' + MC.esc(a.fonte_nome || "fonte") + ' ↗</a>'
        : "";
      return '<article class="acao">' +
        '<div class="acao-top"><span class="stamp ' + cor + '">' + labelAcao(a) + '</span>' +
        '<span class="meta">' + MC.fmtData(a.data) + ' · ' + MC.esc(a.tipo) + ' · ' + MC.esc(a.esfera) + '</span></div>' +
        '<h3>' + MC.esc(a.titulo) + '</h3>' +
        '<p class="fato"><b>' + rotuloFato + '</b> ' + MC.esc(a.fato || "") +
        '</p>' + fonte +
        (a.versao_prefeitura ? '<p class="fato"><b>Versão da prefeitura:</b> ' + MC.esc(a.versao_prefeitura) + '</p>' : "") +
        '<div class="lado"><b>Opiniões de moradores</b><p>' + opin + '</p></div>' +
        (a.proximos_passos ? '<p class="falta"><b>Próximos passos:</b> ' + MC.esc(a.proximos_passos) + '</p>' : "") +
        '<div class="meta">' + caso + '</div>' +
        '</article>';
    }).join("");
  }

  function iniciarEventos() {
    Array.prototype.forEach.call(document.querySelectorAll("#v-acoes .chip"), function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#v-acoes .chip"), function (c) { c.classList.remove("on"); });
        b.classList.add("on");
        filtroAcao = b.getAttribute("data-s") || "";
        renderAcoes();
      });
    });
  }

  function iniciar() {
    iniciarEventos();
    MC.getJSON("/api/mapa/prefeitura").then(function (r) {
      oficios = r.oficios || [];
      acoes = r.acoes || [];
      MC.setRodapeData(r.atualizado_em);
      renderOficios();
      renderAcoes();
    }).catch(function () {
      $("of-status").textContent = "Não foi possível carregar os dados.";
      $("oficios").innerHTML = '<p class="empty">Recarregue a página em instantes.</p>';
      $("acoes-lista").innerHTML = '<p class="empty">Recarregue a página em instantes.</p>';
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
