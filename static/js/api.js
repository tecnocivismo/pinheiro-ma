/* Utilitários compartilhados do Mapa Cidadão. */
window.MC = (function () {
  var STATUS = {
    nao: { l: "Não notificado", st: "st-nao", bg: "bg-nao", color: "#EAE6DF", text: "#1C1C1A" },
    notif: { l: "Notificado", st: "st-notif", bg: "bg-notif", color: "#ACA194", text: "#1C1C1A" },
    resolvido: { l: "Resolvido", st: "st-resolvido", bg: "bg-resolvido", color: "#7F877D", text: "#1C1C1A" }
  };

  var EMOJI = {
    "Infraestrutura": "🕳️", "Educação": "🏫", "Saúde": "🏥", "Saneamento": "🚰",
    "Iluminação": "💡", "Segurança": "🚸", "Meio Ambiente": "🌳", "Outros": "📍"
  };

  var LEIS = window.MC_LEIS || "https://leis-pinheiro-ema.pages.dev";

  function getJSON(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (r) {
      if (!r.ok) {
        var e = new Error("HTTP " + r.status);
        e.status = r.status;
        throw e;
      }
      return r.json();
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtData(iso) {
    if (!iso) return "";
    var p = String(iso).slice(0, 10).split("-");
    if (p.length !== 3) return iso;
    return p[2] + "/" + p[1] + "/" + p[0];
  }

  function dataLocal(iso) {
    var p = String(iso).slice(0, 10).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function diasDesde(iso) {
    if (!iso) return 0;
    var hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((hoje - dataLocal(iso)) / 86400000));
  }

  function status(s) { return STATUS[s] || STATUS.nao; }

  function catEmoji(c) { return EMOJI[c] || "📍"; }

  function casoUrl(codigo) { return "/caso/" + encodeURIComponent(codigo) + "/"; }

  function leisUrl(slug) {
    if (!slug) return LEIS + "/proposicoes/";
    return LEIS + "/proposicoes/" + encodeURIComponent(slug) + "/";
  }

  function estadoOficio(o) {
    if (o.resposta_data) return { key: "ok", label: "Respondido", color: "#7F877D" };
    if (o.dias > o.prazo_dias) return { key: "atraso", label: "Sem resposta · prazo vencido", color: "#EAE6DF" };
    return { key: "aguard", label: "Aguardando resposta", color: "#ACA194" };
  }

  function shareWhatsApp(url, texto) {
    var t = encodeURIComponent((texto ? texto + " " : "") + url);
    window.open("https://wa.me/?text=" + t, "_blank", "noopener");
  }

  function copiar(texto) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(texto).catch(function () {
        window.prompt("Copie o link:", texto);
      });
    }
    window.prompt("Copie o link:", texto);
    return Promise.resolve();
  }

  function compartilhar(url, texto) {
    if (navigator.share) {
      navigator.share({ title: "Mapa Cidadão Pinheiro", text: texto, url: url }).catch(function () {});
    } else {
      shareWhatsApp(url, texto);
    }
  }

  function setRodapeData(iso) {
    var el = document.getElementById("rodape-data");
    if (el) el.textContent = fmtData(iso) || "—";
  }

  return {
    STATUS: STATUS, LEIS: LEIS,
    getJSON: getJSON, esc: esc, fmtData: fmtData, diasDesde: diasDesde,
    status: status, catEmoji: catEmoji, casoUrl: casoUrl, leisUrl: leisUrl,
    estadoOficio: estadoOficio, shareWhatsApp: shareWhatsApp, copiar: copiar,
    compartilhar: compartilhar, setRodapeData: setRodapeData
  };
})();
