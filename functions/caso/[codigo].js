import { getDetalhe } from "../api/mapa/_lib.js";

const STATUS = {
  nao: { l: "Não notificado", bg: "bg-nao" },
  notif: { l: "Notificado", bg: "bg-notif" },
  resolvido: { l: "Resolvido", bg: "bg-resolvido" }
};

const EMOJI = {
  "Infraestrutura": "🕳️", "Educação": "🏫", "Saúde": "🏥", "Saneamento": "🚰",
  "Iluminação": "💡", "Segurança": "🚸", "Meio Ambiente": "🌳", "Outros": "📍"
};

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function fmtData(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

function resumo(texto, limite = 160) {
  const t = String(texto || "").replace(/\s+/g, " ").trim();
  return t.length > limite ? t.slice(0, limite - 1).trim() + "…" : t;
}

function head({ title, desc, canonical, image, tipo }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:type" content="${tipo || "article"}">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Mapa Cidadão Pinheiro">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,700;9..144,900&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<link rel="stylesheet" href="/css/main.css">
</head>`;
}

function cabecalho() {
  return `<div class="strip"><div class="wrap">
  <span>Mapa Cidadão · Pinheiro/MA</span><span>Projeto cidadão independente</span>
</div></div>
<header class="mast"><div class="wrap"><div>
  <a class="brand" href="/" style="display:flex;align-items:center;gap:12px">
    <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 2C15 2 8 9 8 18c0 12 16 28 16 28s16-16 16-28C40 9 33 2 24 2z" fill="#d2432a"/>
      <rect x="17" y="10" width="14" height="14" fill="#faf6ec"/>
      <path d="M17 17h14M24 10v14" stroke="#1c1a16" stroke-width="1.3"/>
      <circle cx="24" cy="17" r="2.4" fill="#2d7650"/>
    </svg>
    <span>Mapa <em>Cidadão</em><small>Pinheiro · MA</small></span>
  </a>
  <div class="tagline">Mapeie, cobre, resolva. A cidade visível para todos.</div>
</div></div></header>
<nav><div class="wrap">
  <a href="/">Painel e mapa</a>
  <a href="/camara/">Câmara (legislativo)</a>
  <a href="/prefeitura/">Prefeitura (executivo)</a>
  <a href="/como-funciona/">Como funciona</a>
</div></nav>`;
}

function rodape() {
  return `<footer><div class="wrap">
  <div><strong>Mapa Cidadão Pinheiro</strong> · projeto cidadão independente.<br>
  Não substitui os canais oficiais da prefeitura.</div>
  <nav><div class="wrap"><a href="https://leis.sivaldodavi.com.br" target="_blank" rel="noopener">Site de leis</a><a href="/como-funciona/">Como funciona</a></div></nav>
</div></footer>`;
}

function resumoServer(d) {
  const p = d.problema;
  const st = STATUS[p.status] || STATUS.nao;
  const foto = d.fotos && d.fotos[0]
    ? `<div class="photo"><img src="/api/mapa/fotos/${d.fotos[0].id}" alt="Foto do caso ${esc(p.codigo)}"></div>`
    : `<div class="photo">${EMOJI[p.categoria] || "📍"}</div>`;
  const caption = d.fotos && d.fotos[0]
    ? `Foto registrada em ${fmtData(d.fotos[0].data_foto || p.data_relato)}. Localização: ${esc(p.bairro)}.`
    : "Sem foto registrada para este caso.";
  return `<div class="detail">
  <div>${foto}<p class="caption">${esc(caption)}</p></div>
  <div>
    <div class="kicker-line">Caso ${esc(p.codigo)} · ${esc(p.categoria)} · ${esc(p.bairro)}</div>
    <h1>${esc(p.titulo)}</h1>
    <p class="lede">${esc(p.descricao || "")}</p>
    <span class="stamp ${st.bg}" style="font-size:12px">${st.l}</span>
    <dl class="facts">
      <dt>Afeta</dt><dd>${esc(p.afeta || "Não informado")}</dd>
      <dt>Relatado</dt><dd>${fmtData(p.data_relato)}</dd>
      <dt>Categoria</dt><dd>${esc(p.categoria)}</dd>
      <dt>Bairro</dt><dd>${esc(p.bairro)}</dd>
      <dt>Apoios</dt><dd>${p.apoios || 0} pessoas relataram o mesmo problema</dd>
    </dl>
    <p class="sec-sub">Carregando fotos, mapa, linha do tempo e compartilhamento…</p>
  </div>
</div>`;
}

export async function onRequestGet({ request, env, params }) {
  const origin = new URL(request.url).origin;
  const codigo = String(params.codigo || "").toUpperCase();

  if (!env.DB || !/^MC-\d{4}$/.test(codigo)) {
    return new Response(head({
      title: "Caso não encontrado · Mapa Cidadão",
      desc: "O caso procurado não existe ou não está publicado.",
      canonical: `${origin}/`,
      image: `${origin}/og.png`,
      tipo: "website"
    }) + `<body>${cabecalho()}<main><div class="wrap"><section class="view on">
      <div class="kicker">Erro 404</div><h2 class="page-title">Caso não encontrado</h2>
      <p class="sec-sub">Confira o código, no formato MC-0003, ou volte ao painel.</p>
      <p><a class="btn line" href="/">← Voltar ao painel</a></p>
    </section></div></main>${rodape()}</body></html>`, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  }

  let detalhe;
  try {
    detalhe = await getDetalhe(env, codigo);
  } catch (e) {
    console.error("caso:", e);
    return new Response("Falha ao carregar o caso.", { status: 500 });
  }

  if (!detalhe) {
    return new Response(head({
      title: "Caso não encontrado · Mapa Cidadão",
      desc: "O caso procurado não existe ou não está publicado.",
      canonical: `${origin}/caso/${encodeURIComponent(codigo)}/`,
      image: `${origin}/og.png`,
      tipo: "website"
    }) + `<body>${cabecalho()}<main><div class="wrap"><section class="view on">
      <div class="kicker">Erro 404</div><h2 class="page-title">Caso não encontrado</h2>
      <p class="sec-sub">O caso ${esc(codigo)} não está publicado. Confira o código ou volte ao painel.</p>
      <p><a class="btn line" href="/">← Voltar ao painel</a></p>
    </section></div></main>${rodape()}</body></html>`, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  }

  const p = detalhe.problema;
  const st = STATUS[p.status] || STATUS.nao;
  const canonical = `${origin}/caso/${encodeURIComponent(p.codigo)}/`;
  const imagem = detalhe.fotos && detalhe.fotos[0]
    ? `${origin}/api/mapa/fotos/${detalhe.fotos[0].id}`
    : `${origin}/og.png`;
  const desc = resumo(p.descricao) || `${p.categoria} · ${p.bairro} · ${st.l}.`;
  const titulo = `${p.titulo} · ${p.codigo}`;
  const json = JSON.stringify(detalhe).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

  const html = `${head({ title: titulo, desc, canonical, image: imagem, tipo: "article" })}
<body>
${cabecalho()}
<main><div class="wrap">
  <p style="margin:18px 0 0"><a href="/" class="mono" style="font-size:13px">← voltar ao painel</a></p>
  <div id="caso-root">${resumoServer(detalhe)}</div>
</div></main>
${rodape()}
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script src="/js/api.js"></script>
<script>window.__CASO__ = ${json};</script>
<script src="/js/map.js"></script>
<script src="/js/caso.js"></script>
</body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60"
    }
  });
}
