import { json, erro, getCamara } from "./_lib.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return erro("Banco de dados indisponível.", 500);
  try {
    return json(await getCamara(env));
  } catch (e) {
    console.error("camara:", e);
    return erro("Falha ao consultar as indicações.", 500);
  }
}
