-- =====================================================================
-- Mapa Cidadão — schema das tabelas do site (D1 / SQLite).
-- Só cria as tabelas `mapa_*`; nada das tabelas de leis é tocado.
-- Idempotente: pode ser executado mais de uma vez.
--
-- Ordem de uso em um banco novo:
--   1. sql/schema.sql
--   2. sql/seed_exemplo.sql   (dados de exemplo, opcional)
-- =====================================================================

PRAGMA foreign_keys = ON;

-- Casos / problemas relatados.
CREATE TABLE IF NOT EXISTS mapa_problemas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo         TEXT    NOT NULL UNIQUE,
  titulo         TEXT    NOT NULL,
  descricao      TEXT,
  categoria      TEXT    NOT NULL,
  bairro         TEXT    NOT NULL,
  latitude       REAL    NOT NULL,
  longitude      REAL    NOT NULL,
  afeta          TEXT,
  status         TEXT    NOT NULL DEFAULT 'nao'
                 CHECK (status IN ('nao', 'notif', 'resolvido')),
  data_relato    TEXT    NOT NULL,
  data_resolucao TEXT,
  apoios         INTEGER NOT NULL DEFAULT 0,
  publicado      INTEGER NOT NULL DEFAULT 0 CHECK (publicado IN (0, 1)),
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_mapa_problemas_publicado
  ON mapa_problemas (publicado, data_relato DESC);

-- Ofícios enviados aos órgãos.
CREATE TABLE IF NOT EXISTS mapa_oficios (
  protocolo      TEXT    PRIMARY KEY,
  orgao          TEXT    NOT NULL,
  esfera         TEXT,
  problema_id    INTEGER NOT NULL REFERENCES mapa_problemas (id) ON DELETE CASCADE,
  data_envio     TEXT    NOT NULL,
  prazo_dias     INTEGER,
  resposta_data  TEXT,
  resposta_texto TEXT
);

CREATE INDEX IF NOT EXISTS idx_mapa_oficios_problema
  ON mapa_oficios (problema_id);

-- Linha do tempo do caso.
CREATE TABLE IF NOT EXISTS mapa_eventos (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  problema_id      INTEGER NOT NULL REFERENCES mapa_problemas (id) ON DELETE CASCADE,
  data             TEXT    NOT NULL,
  tipo             TEXT    NOT NULL,
  descricao        TEXT,
  fonte_url        TEXT,
  oficio_protocolo TEXT    REFERENCES mapa_oficios (protocolo) ON DELETE SET NULL,
  materia_id       INTEGER,
  publicado        INTEGER NOT NULL DEFAULT 0 CHECK (publicado IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_mapa_eventos_problema
  ON mapa_eventos (problema_id, data);

-- Ações / respostas da prefeitura.
CREATE TABLE IF NOT EXISTS mapa_acoes (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  problema_id       INTEGER REFERENCES mapa_problemas (id) ON DELETE SET NULL,
  titulo            TEXT    NOT NULL,
  esfera            TEXT,
  tipo              TEXT,
  status            TEXT,
  data              TEXT    NOT NULL,
  fato              TEXT,
  fonte_nome        TEXT,
  fonte_url         TEXT,
  versao_prefeitura TEXT,
  proximos_passos   TEXT,
  publicado         INTEGER NOT NULL DEFAULT 0 CHECK (publicado IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_mapa_acoes_problema
  ON mapa_acoes (problema_id);

CREATE INDEX IF NOT EXISTS idx_mapa_acoes_publicado
  ON mapa_acoes (publicado, data DESC);

-- Opiniões de moradores sobre um caso ou uma ação.
CREATE TABLE IF NOT EXISTS mapa_opinioes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  problema_id INTEGER REFERENCES mapa_problemas (id) ON DELETE CASCADE,
  acao_id     INTEGER REFERENCES mapa_acoes (id) ON DELETE CASCADE,
  texto       TEXT    NOT NULL,
  data        TEXT    NOT NULL,
  fonte_url   TEXT,
  publicado   INTEGER NOT NULL DEFAULT 0 CHECK (publicado IN (0, 1)),
  CHECK (problema_id IS NOT NULL OR acao_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_mapa_opinioes_problema
  ON mapa_opinioes (problema_id);

CREATE INDEX IF NOT EXISTS idx_mapa_opinioes_acao
  ON mapa_opinioes (acao_id);

-- Fotos no bucket R2 privado (a chave é o caminho do objeto).
CREATE TABLE IF NOT EXISTS mapa_fotos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  problema_id INTEGER NOT NULL REFERENCES mapa_problemas (id) ON DELETE CASCADE,
  chave_r2    TEXT    NOT NULL,
  tipo        TEXT    NOT NULL DEFAULT 'antes' CHECK (tipo IN ('antes', 'depois')),
  data_foto   TEXT,
  publicado   INTEGER NOT NULL DEFAULT 0 CHECK (publicado IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_mapa_fotos_problema
  ON mapa_fotos (problema_id, publicado);

-- Vínculo do caso com indicações/proposições já cadastradas (tabela de leis).
-- Sem FK para `materia`: essa tabela pertence ao projeto de leis.
CREATE TABLE IF NOT EXISTS mapa_problema_materia (
  problema_id INTEGER NOT NULL REFERENCES mapa_problemas (id) ON DELETE CASCADE,
  materia_id  INTEGER NOT NULL,
  PRIMARY KEY (problema_id, materia_id)
);

CREATE INDEX IF NOT EXISTS idx_mapa_problema_materia_materia
  ON mapa_problema_materia (materia_id);
