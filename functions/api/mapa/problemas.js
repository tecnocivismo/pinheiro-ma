import { json, erro, getLista } from "./_lib.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return erro("Banco de dados indisponível.", 500);
  try {
    return json(await getLista(env));
  } catch (e) {
    console.error("problemas:", e);
    return erro("Falha ao consultar os problemas.", 500);
  }
}
