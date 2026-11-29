import { json, erro, getDetalhe } from "../_lib.js";

export async function onRequestGet({ env, params }) {
  if (!env.DB) return erro("Banco de dados indisponível.", 500);
  const codigo = String(params.codigo || "").toUpperCase();
  if (!/^MC-\d{4}$/.test(codigo)) return erro("Código inválido. Use o formato MC-0001.", 400);
  try {
    const detalhe = await getDetalhe(env, codigo);
    if (!detalhe) return erro("Caso não encontrado.", 404);
    return json(detalhe);
  } catch (e) {
    console.error("problema:", e);
    return erro("Falha ao consultar o caso.", 500);
  }
}
