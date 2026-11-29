/* Componente de mapa compartilhado (painel e ficha do caso). */
window.MC = window.MC || {};

MC.criarMapa = function (container, opts) {
  opts = opts || {};
  var el = typeof container === "string" ? document.getElementById(container) : container;
  if (!el) return null;

  var map = L.map(el, { scrollWheelZoom: false, zoomControl: true })
    .setView(opts.centro || [-2.5206, -45.0821], opts.zoom || 14);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(map);

  if (opts.interativo === false) {
    map.dragging.disable();
    map.touchZoom.disable();
    map.doubleClickZoom.disable();
    map.scrollWheelZoom.disable();
    map.boxZoom.disable();
    map.keyboard.disable();
    if (map.zoomControl) map.zoomControl.remove();
  }

  var problemasLayer = L.layerGroup().addTo(map);
  var acoesLayer = L.layerGroup().addTo(map);
  var acoesVisiveis = opts.acoes !== false;

  function popupProblema(p) {
    var st = MC.status(p.status);
    var foto = p.capa ? '<img src="' + MC.esc(p.capa) + '" alt="">' : "";
    var cam = p.tem_indicacao ? '<span class="stamp st-cam" style="margin-top:4px">Na Câmara</span>' : "";
    return '<div class="map-popup">' + foto +
      '<h4>' + MC.esc(p.titulo) + '</h4>' +
      '<div class="meta">' + MC.esc(p.codigo) + ' · ' + MC.esc(p.bairro) + ' · ' + MC.esc(MC.fmtData(p.data_relato)) + '</div>' +
      '<div style="margin-top:5px"><span class="stamp ' + st.st + '">' + st.l + '</span> ' + cam + '</div>' +
      '<a href="' + MC.casoUrl(p.codigo) + '">Abrir a ficha →</a></div>';
  }

  function popupAcao(a, p) {
    return '<div class="map-popup"><h4>' + MC.esc(a.titulo) + '</h4>' +
      '<div class="meta">Ação da prefeitura · ' + MC.esc(a.status) + ' · ' + MC.esc(MC.fmtData(a.data)) + '</div>' +
      '<a href="' + MC.casoUrl(p.codigo) + '">Ver no caso ' + MC.esc(p.codigo) + ' →</a></div>';
  }

  function pinProblema(p, i) {
    var st = MC.status(p.status);
    var html = '<div class="map-pin ' + (p.status === "notif" ? "notif" : "") + '" style="--pin:' + st.color + '">' +
      '<span>' + (i + 1) + '</span>' + (p.tem_indicacao ? '<i class="map-pin-cam"></i>' : "") + '</div>';
    var icon = L.divIcon({ className: "map-pin-wrap", html: html, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -16] });
    var m = L.marker([p.lat, p.lng], { icon: icon, title: p.titulo });
    m.bindPopup(popupProblema(p));
    return m;
  }

  function pinAcao(a, p) {
    var icon = L.divIcon({
      className: "map-pin-wrap",
      html: '<div class="map-action" title="Ação da prefeitura">▦</div>',
      iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -12]
    });
    var m = L.marker([p.lat, p.lng], { icon: icon, title: a.titulo });
    m.bindPopup(popupAcao(a, p));
    return m;
  }

  function limpar() {
    problemasLayer.clearLayers();
    acoesLayer.clearLayers();
  }

  function setData(problemas, acoes) {
    limpar();
    problemas = problemas || [];
    var validos = problemas.filter(function (p) {
      return typeof p.lat === "number" && typeof p.lng === "number";
    });
    validos.forEach(function (p, i) {
      pinProblema(p, i).addTo(problemasLayer);
    });
    (acoes || []).forEach(function (a) {
      var p = a.problema;
      if (!p || typeof p.lat !== "number") return;
      pinAcao(a, p).addTo(acoesLayer);
    });
    if (validos.length) {
      var bounds = L.latLngBounds(validos.map(function (p) { return [p.lat, p.lng]; }));
      if (validos.length === 1) {
        map.setView(bounds.getCenter(), opts.zoom || 16);
      } else {
        map.fitBounds(bounds.pad(0.18), { maxZoom: 15 });
      }
    }
  }

  function toggleAcoes(on) {
    acoesVisiveis = !!on;
    if (on) map.addLayer(acoesLayer);
    else map.removeLayer(acoesLayer);
  }

  if (!acoesVisiveis) map.removeLayer(acoesLayer);

  function ponto(lat, lng, titulo) {
    limpar();
    map.setView([lat, lng], 16);
    var p = { codigo: "", titulo: titulo || "", bairro: "", data_relato: "", status: "nao", lat: lat, lng: lng };
    L.circleMarker([lat, lng], {
      radius: 11, color: "#1c1a16", weight: 2, fillColor: "#d2432a", fillOpacity: 1
    }).addTo(map).bindPopup('<div class="map-popup"><h4>' + MC.esc(titulo || "Caso") + '</h4></div>');
    return p;
  }

  var api = {
    map: map,
    setData: setData,
    toggleAcoes: toggleAcoes,
    ponto: ponto
  };

  if (opts.problemas) setData(opts.problemas, opts.acoes);
  return api;
};
