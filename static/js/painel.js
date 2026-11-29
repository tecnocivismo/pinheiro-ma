/* Painel da cidade. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var dados = [];
  var estado = { categoria: "", bairro: "", status: "", cam: false, ordem: "recentes" };
  var mapa = null;

  function lerURL() {
    var q = new URLSearchParams(location.search);
    estado.categoria = q.get("categoria") || "";
    estado.bairro = q.get("bairro") || "";
    estado.status = q.get("status") || "";
    estado.cam = q.get("cam") === "1";
    estado.ordem = q.get("ordem") === "antigos" ? "antigos" : "recentes";
  }

  function gravarURL() {
    var q = new URLSearchParams();
    if (estado.categoria) q.set("categoria", estado.categoria);
    if (estado.bairro) q.set("bairro", estado.bairro);
    if (estado.status) q.set("status", estado.status);
    if (estado.cam) q.set("cam", "1");
    if (estado.ordem !== "recentes") q.set("ordem", estado.ordem);
    var s = q.toString();
    history.replaceState(null, "", s ? "?" + s : location.pathname);
  }

  function filtrados() {
    var out = dados.filter(function (p) {
      if (estado.categoria && p.categoria !== estado.categoria) return false;
      if (estado.bairro && p.bairro !== estado.bairro) return false;
      if (estado.status && p.status !== estado.status) return false;
      if (estado.cam && !p.tem_indicacao) return false;
      return true;
    });
    out.sort(function (a, b) {
      var da = a.data_relato || "", db = b.data_relato || "";
      return estado.ordem === "antigos" ? (da < db ? -1 : da > db ? 1 : 0) : (da > db ? -1 : da < db ? 1 : 0);
    });
    return out;
  }

  function plural(n, um, muitos) { return n === 1 ? um : muitos; }

  function contadores() {
    var total = dados.length;
    var notif = dados.filter(function (p) { return p.tem_oficio; }).length;
    var resol = dados.filter(function (p) { return p.status === "resolvido"; }).length;
    var cam = dados.filter(function (p) { return p.tem_indicacao; }).length;
    $("c-total").textContent = total;
    $("c-notif").textContent = notif;
    $("c-resolv").textContent = resol;
    $("c-cam").textContent = cam;
    if (!total) {
      $("manchete").textContent = "Nenhum problema publicado ainda.";
    } else {
      $("manchete").innerHTML = total + " " + plural(total, "problema registrado", "problemas registrados") +
        ". Só <em>" + notif + "</em> " + plural(notif, "foi levado", "foram levados") + " à prefeitura.";
    }
  }

  function renderLista() {
    var f = filtrados();
    $("lista-status").textContent = f.length + " " + plural(f.length, "caso exibido", "casos exibidos");
    if (!f.length) {
      $("lista").innerHTML = '<p class="empty" style="margin-top:12px">Nenhum caso com esse filtro.</p>';
      return;
    }
    $("lista").innerHTML = f.map(function (p) {
      var st = MC.status(p.status);
      var aberto = p.status === "resolvido" ? "resolvido" : "aberto há " + (p.dias_aberto || 0) + " dias";
      return '<button class="ticket" type="button" data-codigo="' + MC.esc(p.codigo) + '">' +
        '<div class="thumb">' + MC.catEmoji(p.categoria) + '</div>' +
        '<div><div class="meta">' + MC.esc(p.codigo) + ' · ' + MC.esc(p.bairro) + ' · ' + aberto + '</div>' +
        '<h4>' + MC.esc(p.titulo) + '</h4>' +
        '<div class="stamps"><span class="stamp ' + st.st + '">' + st.l + '</span>' +
        (p.tem_indicacao ? '<span class="stamp st-cam">Na Câmara</span>' : "") +
        (p.status === "resolvido" ? "" : "") +
        '</div></div></button>';
    }).join("");
    Array.prototype.forEach.call($("lista").querySelectorAll(".ticket"), function (b) {
      b.addEventListener("click", function () {
        location.href = MC.casoUrl(b.getAttribute("data-codigo"));
      });
    });
  }

  function renderMapa() {
    if (!mapa) return;
    var f = filtrados();
    var acoes = [];
    f.forEach(function (p) {
      (p.acoes || []).forEach(function (a) {
        acoes.push({ id: a.id, titulo: a.titulo, status: a.status, data: a.data, problema: p });
      });
    });
    mapa.setData(f, acoes);
  }

  function renderBairros() {
    var f = filtrados();
    var mapaB = {};
    f.forEach(function (p) {
      if (!mapaB[p.bairro]) mapaB[p.bairro] = { total: 0, resolvidos: 0 };
      mapaB[p.bairro].total++;
      if (p.status === "resolvido") mapaB[p.bairro].resolvidos++;
    });
    var lista = Object.keys(mapaB).map(function (b) {
      return { bairro: b, total: mapaB[b].total, resolvidos: mapaB[b].resolvidos, abertos: mapaB[b].total - mapaB[b].resolvidos };
    }).sort(function (a, b) { return b.total - a.total; });
    if (!lista.length) {
      $("bairros").innerHTML = '<p class="empty">Sem dados para os filtros atuais.</p>';
      return;
    }
    var max = Math.max.apply(null, lista.map(function (x) { return x.total; }).concat([1]));
    $("bairros").innerHTML = lista.map(function (x) {
      return '<div class="brow"><div>' + MC.esc(x.bairro) +
        '<small>' + x.total + ' ' + plural(x.total, "relato", "relatos") + ' · ' + x.resolvidos + ' resolvidos</small></div>' +
        '<div class="bar"><i style="width:' + (x.abertos / max * 100) + '%"></i><i class="r" style="width:' + (x.resolvidos / max * 100) + '%"></i></div>' +
        '<div class="mono" style="text-align:right">' + x.abertos + ' ab.</div></div>';
    }).join("");
  }

  function render() {
    contadores();
    renderLista();
    renderMapa();
    renderBairros();
    gravarURL();
  }

  function popularBairros() {
    var sel = $("f-bairro");
    var bairros = {};
    dados.forEach(function (p) { if (p.bairro) bairros[p.bairro] = true; });
    Object.keys(bairros).sort().forEach(function (b) {
      var o = document.createElement("option");
      o.value = b; o.textContent = b;
      sel.appendChild(o);
    });
    sel.value = estado.bairro;
  }

  function alternarStatus(btn) {
    Array.prototype.forEach.call(document.querySelectorAll("#f-status .chip"), function (c) {
      c.classList.toggle("on", c === btn);
    });
    estado.status = btn.getAttribute("data-s") || "";
    render();
  }

  function csv() {
    var linhas = [["codigo", "titulo", "categoria", "bairro", "data_relato", "status", "apoios"]];
    filtrados().forEach(function (p) {
      linhas.push([p.codigo, p.titulo, p.categoria, p.bairro, p.data_relato, p.status, p.apoios]);
    });
    var txt = "\ufeff" + linhas.map(function (l) {
      return l.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";");
    }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" }));
    a.download = "mapa-cidadao-problemas.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function iniciarEventos() {
    $("f-cat").addEventListener("change", function () { estado.categoria = this.value; render(); });
    $("f-bairro").addEventListener("change", function () { estado.bairro = this.value; render(); });
    $("f-ord").addEventListener("change", function () { estado.ordem = this.value; render(); });
    Array.prototype.forEach.call(document.querySelectorAll("#f-status .chip"), function (b) {
      b.addEventListener("click", function () { alternarStatus(b); });
    });
    $("f-cam").addEventListener("click", function () {
      estado.cam = !estado.cam;
      this.classList.toggle("on", estado.cam);
      this.setAttribute("aria-pressed", estado.cam ? "true" : "false");
      render();
    });
    $("btn-csv").addEventListener("click", csv);
    $("toggle-acoes").addEventListener("change", function () {
      if (mapa) mapa.toggleAcoes(this.checked);
    });
  }

  function falhar() {
    $("manchete").textContent = "Não foi possível carregar os dados.";
    $("lista").innerHTML = '<p class="empty" style="margin-top:12px">Recarregue a página em instantes. Se persistir, o banco pode estar indisponível.</p>';
    $("lista-status").textContent = "Erro ao carregar.";
  }

  function iniciar() {
    lerURL();
    iniciarEventos();
    mapa = MC.criarMapa("mapa-main", { acoes: false, zoom: 14 });
    MC.getJSON("/api/mapa/problemas").then(function (resp) {
      dados = resp.itens || [];
      MC.setRodapeData(resp.atualizado_em);
      var at = resp.atualizado_em ? "Dados até " + MC.fmtData(resp.atualizado_em) : "";
      if (at) $("lista-status").textContent = at;
      popularBairros();
      $("f-cat").value = estado.categoria;
      $("f-ord").value = estado.ordem;
      $("f-cam").classList.toggle("on", estado.cam);
      $("f-cam").setAttribute("aria-pressed", estado.cam ? "true" : "false");
      var chip = document.querySelector('#f-status .chip[data-s="' + estado.status + '"]');
      if (chip) alternarStatus(chip); else render();
    }).catch(falhar);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
