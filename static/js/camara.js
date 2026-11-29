/* Página da Câmara. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var itens = [];

  function linha(i) {
    var st = MC.status(i.status);
    var antiga = i.status !== "resolvido" && Number(i.ano) <= new Date().getFullYear() - 1;
    return '<tr class="' + (antiga ? "old" : "") + '">' +
      '<td><a href="' + MC.casoUrl(i.codigo) + '"><b style="font-family:var(--serif)">' + MC.esc(i.titulo) + '</b></a>' +
      '<br><span class="mono" style="font-size:12px;color:var(--mute)">' + MC.esc(i.codigo) + ' · ' + MC.esc(i.bairro) + '</span></td>' +
      '<td>' + MC.esc(i.vereador || "Não identificado") + '</td>' +
      '<td class="mono">' + MC.esc(i.tipo) + ' nº ' + MC.esc(i.numero) + '/' + MC.esc(i.ano) +
      '<br><span style="color:var(--mute);font-size:12px">caso relatado em ' + MC.esc(MC.fmtData(i.data_relato)) + '</span></td>' +
      '<td><span class="stamp ' + st.st + '">' + st.l + '</span>' +
      (antiga ? '<span class="warn">Indicação de ano anterior sem andamento registrado</span>' : "") + '</td>' +
      '<td><a class="ref" href="' + MC.leisUrl(i.slug) + '" target="_blank" rel="noopener">Ver no site de leis ↗</a></td>' +
      '</tr>';
  }

  function render() {
    $("k1").textContent = itens.length;
    $("k2").textContent = itens.filter(function (i) { return i.status !== "resolvido"; }).length;
    $("cam-status").textContent = itens.length ? itens.length + " indicações vinculadas" : "Nenhuma indicação vinculada ainda.";
    if (!itens.length) {
      $("tb-cam").innerHTML = '<tr><td colspan="5"><p class="empty">Ainda não há indicações vinculadas aos casos publicados. Quando uma indicação for associada a um problema, ela aparece aqui com o link para o site de leis.</p></td></tr>';
      return;
    }
    $("tb-cam").innerHTML = itens.map(linha).join("");
  }

  function iniciar() {
    MC.getJSON("/api/mapa/camara").then(function (r) {
      itens = r.itens || [];
      MC.setRodapeData(r.atualizado_em);
      render();
    }).catch(function () {
      $("cam-status").textContent = "Não foi possível carregar as indicações.";
      $("tb-cam").innerHTML = '<tr><td colspan="5"><p class="empty">Recarregue a página em instantes.</p></td></tr>';
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
