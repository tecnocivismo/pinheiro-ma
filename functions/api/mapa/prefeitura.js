import { json, erro, getPrefeitura } from "./_lib.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return erro("Banco de dados indisponível.", 500);
  try {
    return json(await getPrefeitura(env));
  } catch (e) {
    console.error("prefeitura:", e);
    return erro("Falha ao consultar os dados da prefeitura.", 500);
  }
}
