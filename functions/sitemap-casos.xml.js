export async function onRequestGet({ request, env }) {
  if (!env.DB) return new Response("Banco indisponível.", { status: 500 });

  let rows = [];
  try {
    const r = await env.DB.prepare(
      `SELECT codigo, data_relato FROM mapa_problemas WHERE publicado = 1 ORDER BY codigo`
    ).bind().all();
    rows = r.results || [];
  } catch (e) {
    console.error("sitemap:", e);
    return new Response("Falha ao gerar o sitemap.", { status: 500 });
  }

  const origin = new URL(request.url).origin;
  const urls = rows.map((p) => {
    const lastmod = p.data_relato ? `<lastmod>${p.data_relato}</lastmod>` : "";
    return `<url><loc>${origin}/caso/${encodeURIComponent(p.codigo)}/</loc>${lastmod}</url>`;
  }).join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600"
    }
  });
}
