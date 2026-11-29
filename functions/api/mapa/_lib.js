// Consultas compartilhadas — somente leitura, colunas públicas.
export const LIMITE = 200;

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60"
    }
  });
}

export function erro(mensagem, status = 400) {
  return json({ erro: mensagem }, status);
}

export function slugProposicao(identificacao) {
  if (!identificacao) return null;
  return String(identificacao)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function getLista(env) {
  const problemas = await env.DB.prepare(
    `SELECT p.id AS pid, p.codigo, p.titulo, p.categoria, p.bairro, p.status,
            p.data_relato, p.data_resolucao, p.apoios,
            p.latitude AS lat, p.longitude AS lng,
            CAST(julianday('now') - julianday(p.data_relato) AS INTEGER) AS dias_aberto,
            EXISTS(SELECT 1 FROM mapa_problema_materia x WHERE x.problema_id = p.id) AS tem_indicacao,
            EXISTS(SELECT 1 FROM mapa_oficios o WHERE o.problema_id = p.id) AS tem_oficio,
            (SELECT f.id FROM mapa_fotos f
              WHERE f.problema_id = p.id AND f.publicado = 1
              ORDER BY CASE WHEN f.tipo = 'antes' THEN 0 ELSE 1 END, f.id
              LIMIT 1) AS capa_id
       FROM mapa_problemas p
      WHERE p.publicado = 1
      ORDER BY p.data_relato DESC, p.id DESC
      LIMIT ?`
  ).bind(LIMITE).all();

  const acoes = await env.DB.prepare(
    `SELECT id, problema_id, titulo, status, data
       FROM mapa_acoes
      WHERE publicado = 1 AND problema_id IS NOT NULL
      ORDER BY data DESC, id DESC
      LIMIT ?`
  ).bind(LIMITE).all();

  const porProblema = {};
  for (const a of acoes.results || []) {
    (porProblema[a.problema_id] ||= []).push({
      id: a.id, titulo: a.titulo, status: a.status, data: a.data
    });
  }

  const itens = (problemas.results || []).map((p) => ({
    codigo: p.codigo,
    titulo: p.titulo,
    categoria: p.categoria,
    bairro: p.bairro,
    status: p.status,
    data_relato: p.data_relato,
    data_resolucao: p.data_resolucao,
    apoios: p.apoios,
    lat: p.lat,
    lng: p.lng,
    dias_aberto: p.dias_aberto,
    tem_indicacao: !!p.tem_indicacao,
    tem_oficio: !!p.tem_oficio,
    capa: p.capa_id ? `/api/mapa/fotos/${p.capa_id}` : null,
    acoes: porProblema[p.pid] || []
  }));

  const atualizado = itens.reduce((max, p) => (p.data_relato > max ? p.data_relato : max), "");

  return { atualizado_em: atualizado || null, total: itens.length, itens };
}

async function primeira(env, sql, ...params) {
  return env.DB.prepare(sql).bind(...params).first();
}

async function todos(env, sql, ...params) {
  const r = await env.DB.prepare(sql).bind(...params).all();
  return r.results || [];
}

export async function getDetalhe(env, codigo) {
  const p = await primeira(
    env,
    `SELECT id, codigo, titulo, descricao, categoria, bairro, latitude, longitude, afeta,
            status, data_relato, data_resolucao, apoios, criado_em,
            CAST(julianday('now') - julianday(data_relato) AS INTEGER) AS dias_aberto
       FROM mapa_problemas
      WHERE codigo = ? AND publicado = 1`,
    codigo
  );
  if (!p) return null;

  const [fotos, eventos, oficios, acoes, opinioes, indicacoes] = await Promise.all([
    todos(env,
      `SELECT id, tipo, data_foto
         FROM mapa_fotos
        WHERE problema_id = ? AND publicado = 1
        ORDER BY CASE WHEN tipo = 'antes' THEN 0 ELSE 1 END, id`,
      p.id),
    todos(env,
      `SELECT data, tipo, descricao, fonte_url, oficio_protocolo, materia_id
         FROM mapa_eventos
        WHERE problema_id = ? AND publicado = 1
        ORDER BY data, id`,
      p.id),
    todos(env,
      `SELECT protocolo, orgao, esfera, data_envio, prazo_dias, resposta_data, resposta_texto,
              CAST(julianday('now') - julianday(data_envio) AS INTEGER) AS dias
         FROM mapa_oficios
        WHERE problema_id = ?
        ORDER BY data_envio DESC`,
      p.id),
    todos(env,
      `SELECT id, titulo, esfera, tipo, status, data, fato, fonte_nome, fonte_url,
              versao_prefeitura, proximos_passos
         FROM mapa_acoes
        WHERE problema_id = ? AND publicado = 1
        ORDER BY data DESC, id DESC`,
      p.id),
    todos(env,
      `SELECT id, texto, data, fonte_url, acao_id
         FROM mapa_opinioes
        WHERE publicado = 1
          AND (problema_id = ? OR acao_id IN (
                SELECT id FROM mapa_acoes WHERE problema_id = ? AND publicado = 1))
        ORDER BY data DESC, id DESC
        LIMIT ?`,
      p.id, p.id, LIMITE),
    todos(env,
      `SELECT m.id AS materia_id, m.tipo, m.numero, m.ano, m.ementa,
              pr.identificacao AS proposicao_identificacao,
              (SELECT v.nome
                 FROM materia_autor ma
                 JOIN vereador v ON v.id = ma.vereador_id
                WHERE ma.materia_id = m.id AND ma.autor_tipo = 'Vereador'
                LIMIT 1) AS vereador
         FROM mapa_problema_materia mpm
         JOIN materia m ON m.id = mpm.materia_id
         LEFT JOIN materia_proposicao mp ON mp.materia_id = m.id
         LEFT JOIN proposicoes pr ON pr.id = mp.proposicao_id
        WHERE mpm.problema_id = ?
        ORDER BY m.ano DESC, m.numero DESC
        LIMIT ?`,
      p.id, LIMITE)
  ]);

  return {
    problema: {
      codigo: p.codigo,
      titulo: p.titulo,
      descricao: p.descricao,
      categoria: p.categoria,
      bairro: p.bairro,
      latitude: p.latitude,
      longitude: p.longitude,
      afeta: p.afeta,
      status: p.status,
      data_relato: p.data_relato,
      data_resolucao: p.data_resolucao,
      apoios: p.apoios,
      dias_aberto: p.dias_aberto
    },
    fotos: fotos.map((f) => ({
      id: f.id, tipo: f.tipo, data_foto: f.data_foto,
      url: `/api/mapa/fotos/${f.id}`
    })),
    eventos,
    oficios,
    acoes,
    opinioes,
    indicacoes: indicacoes.map((i) => ({
      materia_id: i.materia_id,
      tipo: i.tipo,
      numero: i.numero,
      ano: i.ano,
      ementa: i.ementa,
      vereador: i.vereador || null,
      slug: slugProposicao(i.proposicao_identificacao)
    }))
  };
}

export async function getCamara(env) {
  const rows = await todos(env,
    `SELECT p.codigo, p.titulo, p.bairro, p.status, p.data_relato,
            m.id AS materia_id, m.tipo, m.numero, m.ano, m.ementa,
            pr.identificacao AS proposicao_identificacao,
            (SELECT v.nome
               FROM materia_autor ma
               JOIN vereador v ON v.id = ma.vereador_id
              WHERE ma.materia_id = m.id AND ma.autor_tipo = 'Vereador'
              LIMIT 1) AS vereador
       FROM mapa_problema_materia mpm
       JOIN mapa_problemas p ON p.id = mpm.problema_id AND p.publicado = 1
       JOIN materia m ON m.id = mpm.materia_id
       LEFT JOIN materia_proposicao mp ON mp.materia_id = m.id
       LEFT JOIN proposicoes pr ON pr.id = mp.proposicao_id
      ORDER BY p.data_relato DESC, m.ano DESC, m.numero DESC
      LIMIT ?`,
    LIMITE);

  const atualizado = await primeira(env,
    `SELECT MAX(data_relato) AS d FROM mapa_problemas WHERE publicado = 1`);

  return {
    atualizado_em: (atualizado && atualizado.d) || null,
    itens: rows.map((r) => ({
      codigo: r.codigo,
      titulo: r.titulo,
      bairro: r.bairro,
      status: r.status,
      data_relato: r.data_relato,
      materia_id: r.materia_id,
      tipo: r.tipo,
      numero: r.numero,
      ano: r.ano,
      ementa: r.ementa,
      vereador: r.vereador || null,
      slug: slugProposicao(r.proposicao_identificacao)
    }))
  };
}

export async function getPrefeitura(env) {
  const [oficios, acoes, opinioes] = await Promise.all([
    todos(env,
      `SELECT o.protocolo, o.orgao, o.esfera, o.data_envio, o.prazo_dias, o.resposta_data,
              p.codigo, p.titulo,
              CAST(julianday('now') - julianday(o.data_envio) AS INTEGER) AS dias
         FROM mapa_oficios o
         JOIN mapa_problemas p ON p.id = o.problema_id AND p.publicado = 1
        ORDER BY o.data_envio DESC, o.protocolo
        LIMIT ?`,
      LIMITE),
    todos(env,
      `SELECT a.id, a.titulo, a.esfera, a.tipo, a.status, a.data, a.fato,
              a.fonte_nome, a.fonte_url, a.versao_prefeitura, a.proximos_passos,
              p.codigo AS problema_codigo, p.titulo AS problema_titulo
         FROM mapa_acoes a
         LEFT JOIN mapa_problemas p ON p.id = a.problema_id AND p.publicado = 1
        WHERE a.publicado = 1
        ORDER BY a.data DESC, a.id DESC
        LIMIT ?`,
      LIMITE),
    todos(env,
      `SELECT id, acao_id, problema_id, texto, data, fonte_url
         FROM mapa_opinioes
        WHERE publicado = 1 AND acao_id IS NOT NULL
        ORDER BY data DESC, id DESC
        LIMIT ?`,
      LIMITE)
  ]);

  const porAcao = {};
  for (const o of opinioes) {
    (porAcao[o.acao_id] ||= []).push({
      id: o.id, texto: o.texto, data: o.data, fonte_url: o.fonte_url
    });
  }

  const atualizado = await primeira(env,
    `SELECT MAX(data_relato) AS d FROM mapa_problemas WHERE publicado = 1`);

  return {
    atualizado_em: (atualizado && atualizado.d) || null,
    oficios,
    acoes: acoes.map((a) => ({ ...a, opinioes: porAcao[a.id] || [] }))
  };
}
