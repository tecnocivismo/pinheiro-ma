import { erro } from "../_lib.js";

export async function onRequestGet({ env, params }) {
  if (!env.DB || !env.FOTOS) return erro("Armazenamento indisponível.", 500);

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return erro("Foto inválida.", 400);

  try {
    const row = await env.DB.prepare(
      `SELECT f.chave_r2
         FROM mapa_fotos f
         JOIN mapa_problemas p ON p.id = f.problema_id
        WHERE f.id = ? AND f.publicado = 1 AND p.publicado = 1`
    ).bind(id).first();

    if (!row || !row.chave_r2) return erro("Foto não encontrada.", 404);

    const obj = await env.FOTOS.get(row.chave_r2);
    if (!obj) return erro("Arquivo não encontrado.", 404);

    const headers = new Headers();
    headers.set("content-type", (obj.httpMetadata && obj.httpMetadata.contentType) || "image/jpeg");
    headers.set("cache-control", "public, max-age=31536000, immutable");
    headers.set("x-content-type-options", "nosniff");
    return new Response(obj.body, { headers });
  } catch (e) {
    console.error("fotos:", e);
    return erro("Falha ao carregar a foto.", 500);
  }
}
