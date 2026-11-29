-- =====================================================================
-- DADOS DE EXEMPLO — APENAS PARA TESTE VISUAL
-- Este arquivo NÃO deve ser tratado como dado real.
-- Todos os registros ficam nas tabelas mapa_*.
-- Para remover tudo: sql/limpar_exemplos.sql
-- Os vínculos da Câmara apontam para indicações reais já existentes
-- em `materia`, apenas para preencher a tela. O vínculo é fictício.
-- =====================================================================

-- Limpa somente os exemplos (idempotente).
DELETE FROM mapa_opinioes
 WHERE problema_id IN (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008'))
    OR acao_id IN (SELECT id FROM mapa_acoes WHERE problema_id IN
       (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008')));
DELETE FROM mapa_eventos
 WHERE problema_id IN (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008'));
DELETE FROM mapa_oficios
 WHERE problema_id IN (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008'));
DELETE FROM mapa_fotos
 WHERE problema_id IN (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008'));
DELETE FROM mapa_acoes
 WHERE problema_id IN (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008'));
DELETE FROM mapa_problema_materia
 WHERE problema_id IN (SELECT id FROM mapa_problemas WHERE codigo IN
       ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008'));
DELETE FROM mapa_problemas
 WHERE codigo IN ('MC-0001','MC-0002','MC-0003','MC-0004','MC-0005','MC-0006','MC-0007','MC-0008');

-- ---------------------------------------------------------------------
-- Problemas
-- ---------------------------------------------------------------------
INSERT INTO mapa_problemas (codigo, titulo, descricao, categoria, bairro, latitude, longitude, afeta, status, data_relato, data_resolucao, apoios, publicado) VALUES
('MC-0001', 'Buraco enorme na Rua das Flores', 'Cratera de cerca de 60 cm perto do ponto de ônibus. Uma moto já derrapou ali na semana passada.', 'Infraestrutura', 'Centro', -2.5198, -45.0815, 'Via principal, ponto de ônibus', 'notif', '2026-09-12', NULL, 23, 1),
('MC-0002', 'Poste apagado em frente à creche', 'O trecho inteiro fica no escuro à noite. Pais chegam e saem da creche com as crianças no escuro.', 'Iluminação', 'Vila Nova', -2.5165, -45.0790, 'Creche municipal', 'nao', '2026-10-02', NULL, 14, 1),
('MC-0003', 'Entulho e lixo em terreno baldio', 'Descarte irregular de entulho e lixo doméstico, com água parada e risco de dengue.', 'Saneamento', 'Jardim das Acácias', -2.5250, -45.0870, 'Quatro casas ao lado', 'resolvido', '2026-10-18', '2026-11-20', 9, 1),
('MC-0004', 'Faixa escolar apagada', 'Crianças atravessam sem nenhuma sinalização no horário de entrada e saída.', 'Segurança', 'Centro', -2.5212, -45.0803, 'Escola municipal', 'nao', '2026-10-25', NULL, 31, 1),
('MC-0005', 'Posto de saúde sem clínico geral', 'Há três semanas o posto funciona sem médico clínico. Pacientes são encaminhados para outro bairro.', 'Saúde', 'Vila Nova', -2.5150, -45.0780, 'Posto de saúde, 400 atendimentos/mês', 'notif', '2026-11-05', NULL, 18, 1),
('MC-0006', 'Esgoto a céu aberto na rua de baixo', 'Vazamento constante na esquina. O cheiro chega à praça e as crianças brincam ali.', 'Saneamento', 'Jardim das Acácias', -2.5265, -45.0885, 'Moradores de 12 casas', 'nao', '2026-11-03', NULL, 12, 1),
('MC-0007', 'Árvore caída bloqueia calçada da praça', 'Árvore caiu depois da chuva e bloqueou a calçada. Cadeirante não consegue passar.', 'Meio Ambiente', 'Centro', -2.5225, -45.0835, 'Calçada e acesso ao coreto', 'resolvido', '2026-11-09', '2026-11-25', 6, 1),
('MC-0008', 'Semáforo queimado no cruzamento', 'O semáforo fica apagado desde agosto. Motoristas param sem regra e há quase-acidentes todo dia.', 'Infraestrutura', 'Centro', -2.5203, -45.0828, 'Via principal', 'notif', '2026-10-14', NULL, 27, 1);

-- ---------------------------------------------------------------------
-- Ofícios
-- ---------------------------------------------------------------------
INSERT INTO mapa_oficios (protocolo, orgao, esfera, problema_id, data_envio, prazo_dias, resposta_data, resposta_texto)
SELECT 'OF-1184/2026', 'Secretaria de Obras', 'municipal', id, '2026-09-20', 30, NULL, NULL FROM mapa_problemas WHERE codigo = 'MC-0001';
INSERT INTO mapa_oficios (protocolo, orgao, esfera, problema_id, data_envio, prazo_dias, resposta_data, resposta_texto)
SELECT 'OF-1226/2026', 'Secretaria de Obras', 'municipal', id, '2026-10-16', 30, NULL, NULL FROM mapa_problemas WHERE codigo = 'MC-0008';
INSERT INTO mapa_oficios (protocolo, orgao, esfera, problema_id, data_envio, prazo_dias, resposta_data, resposta_texto)
SELECT 'OF-1290/2026', 'Secretaria de Meio Ambiente', 'municipal', id, '2026-10-22', 30, '2026-11-11', 'Respondido em 11/11.' FROM mapa_problemas WHERE codigo = 'MC-0003';
INSERT INTO mapa_oficios (protocolo, orgao, esfera, problema_id, data_envio, prazo_dias, resposta_data, resposta_texto)
SELECT 'OF-1344/2026', 'Secretaria de Saúde', 'municipal', id, '2026-11-09', 30, NULL, NULL FROM mapa_problemas WHERE codigo = 'MC-0005';
INSERT INTO mapa_oficios (protocolo, orgao, esfera, problema_id, data_envio, prazo_dias, resposta_data, resposta_texto)
SELECT 'OF-1351/2026', 'Secretaria de Meio Ambiente', 'municipal', id, '2026-11-10', 30, '2026-11-25', 'Respondido em 25/11.' FROM mapa_problemas WHERE codigo = 'MC-0007';

-- ---------------------------------------------------------------------
-- Linha do tempo (mapa_eventos)
-- ---------------------------------------------------------------------
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-09-12', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0001';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-09-20', 'notificado', 'Ofício enviado à Secretaria de Obras.', NULL, 'OF-1184/2026', 1 FROM mapa_problemas WHERE codigo = 'MC-0001';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-01', 'indicacao', 'Indicação de vereador vinculada ao caso.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0001';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-02', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0002';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-18', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0003';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-22', 'notificado', 'Ofício enviado à Secretaria de Meio Ambiente.', NULL, 'OF-1290/2026', 1 FROM mapa_problemas WHERE codigo = 'MC-0003';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-20', 'resolvido', 'Limpeza concluída e área verificada.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0003';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-25', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0004';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-28', 'indicacao', 'Indicação de vereador vinculada ao caso.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0004';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-05', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0005';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-09', 'notificado', 'Ofício enviado à Secretaria de Saúde.', NULL, 'OF-1344/2026', 1 FROM mapa_problemas WHERE codigo = 'MC-0005';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-03', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0006';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-05', 'indicacao', 'Indicação de vereador vinculada ao caso.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0006';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-09', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0007';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-10', 'notificado', 'Ofício enviado à Secretaria de Meio Ambiente.', NULL, 'OF-1351/2026', 1 FROM mapa_problemas WHERE codigo = 'MC-0007';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-11-25', 'resolvido', 'Árvore removida e calçada liberada.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0007';

INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-14', 'reportado', 'Relato aberto com foto e localização.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0008';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-16', 'notificado', 'Ofício enviado à Secretaria de Obras.', NULL, 'OF-1226/2026', 1 FROM mapa_problemas WHERE codigo = 'MC-0008';
INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, publicado)
SELECT id, '2026-10-20', 'indicacao', 'Indicação de vereador vinculada ao caso.', NULL, NULL, 1 FROM mapa_problemas WHERE codigo = 'MC-0008';

-- ---------------------------------------------------------------------
-- Ações da prefeitura
-- ---------------------------------------------------------------------
INSERT INTO mapa_acoes (titulo, esfera, tipo, status, data, fato, fonte_nome, fonte_url, versao_prefeitura, proximos_passos, problema_id, publicado)
SELECT 'Operação tapa-buraco no Centro', 'municipal', 'Obra e manutenção', 'concluida', '2026-11-05',
       'Recapeamento de trechos da Rua das Flores, segundo a prefeitura.',
       'Diário oficial (exemplo)', 'https://exemplo.invalid/diario',
       'A prefeitura informa que o trecho foi recapeado e a sinalização foi refeita.',
       'A prefeitura ainda não informou novos trechos.', id, 1
  FROM mapa_problemas WHERE codigo = 'MC-0001';

INSERT INTO mapa_acoes (titulo, esfera, tipo, status, data, fato, fonte_nome, fonte_url, versao_prefeitura, proximos_passos, problema_id, publicado)
SELECT 'Licitação para troca de semáforos', 'municipal', 'Licitação', 'andamento', '2026-11-16',
       'Edital publicado para contratar a troca de semáforos da região central.',
       'Portal da prefeitura (exemplo)', 'https://exemplo.invalid/portal',
       'A prefeitura diz que a instalação depende da conclusão do processo.',
       'A prefeitura ainda não informou data de instalação.', id, 1
  FROM mapa_problemas WHERE codigo = 'MC-0008';

INSERT INTO mapa_acoes (titulo, esfera, tipo, status, data, fato, fonte_nome, fonte_url, versao_prefeitura, proximos_passos, problema_id, publicado)
SELECT 'Chamamento de clínico geral para o posto', 'municipal', 'Contratação', 'anunciada', '2026-11-20',
       'Anúncio de chamamento para clínico geral no posto de saúde da Vila Nova.',
       'Portal da prefeitura (exemplo)', 'https://exemplo.invalid/portal',
       'A prefeitura diz que o chamamento foi aberto para contratação temporária.',
       'A prefeitura ainda não informou a data de início do atendimento.', id, 1
  FROM mapa_problemas WHERE codigo = 'MC-0005';

INSERT INTO mapa_acoes (titulo, esfera, tipo, status, data, fato, fonte_nome, fonte_url, versao_prefeitura, proximos_passos, problema_id, publicado)
VALUES ('Troca de luminárias por LED na Av. Principal', 'municipal', 'Iluminação', 'concluida', '2026-10-27',
        'Troca de 120 luminárias por LED, segundo a prefeitura.',
        'Portal da prefeitura (exemplo)', 'https://exemplo.invalid/portal',
        'A prefeitura informa que a troca foi concluída na avenida inteira.',
        'A lista dos pontos trocados ainda não foi publicada.', NULL, 1);

-- ---------------------------------------------------------------------
-- Opiniões de moradores (exemplos)
-- ---------------------------------------------------------------------
INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado)
SELECT 'Moradores disseram que o trecho melhorou depois do serviço.', '2026-11-08', 'https://exemplo.invalid/relatos', id, NULL, 1
  FROM mapa_acoes WHERE titulo = 'Operação tapa-buraco no Centro';
INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado)
SELECT 'Um morador pediu que o trecho ao lado também seja incluído.', '2026-11-10', 'https://exemplo.invalid/relatos', id, NULL, 1
  FROM mapa_acoes WHERE titulo = 'Operação tapa-buraco no Centro';
INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado)
SELECT 'Moradores acompanham o processo e pediram uma data para a instalação.', '2026-11-18', 'https://exemplo.invalid/relatos', id, NULL, 1
  FROM mapa_acoes WHERE titulo = 'Licitação para troca de semáforos';
INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado)
SELECT 'Moradores disseram que conseguiram marcar consulta com mais facilidade.', '2026-11-22', 'https://exemplo.invalid/relatos', id, NULL, 1
  FROM mapa_acoes WHERE titulo = 'Chamamento de clínico geral para o posto';
INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado)
SELECT 'Outros moradores pediram informações sobre o horário de atendimento.', '2026-11-23', 'https://exemplo.invalid/relatos', id, NULL, 1
  FROM mapa_acoes WHERE titulo = 'Chamamento de clínico geral para o posto';
INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado)
SELECT 'Moradores disseram que a rua ficou mais iluminada à noite.', '2026-10-29', 'https://exemplo.invalid/relatos', id, NULL, 1
  FROM mapa_acoes WHERE titulo = 'Troca de luminárias por LED na Av. Principal';

-- ---------------------------------------------------------------------
-- Vínculos de EXEMPLO com indicações reais (mapa_problema_materia)
-- Não altera as tabelas de leis; apenas associa casos de exemplo a
-- indicações já cadastradas, para a aba Câmara não ficar vazia.
-- ---------------------------------------------------------------------
INSERT INTO mapa_problema_materia (problema_id, materia_id)
SELECT p.id, m.id FROM mapa_problemas p
  JOIN (SELECT id FROM materia WHERE tipo = 'Indicação' ORDER BY ano DESC, numero DESC LIMIT 1 OFFSET 0) m
 WHERE p.codigo = 'MC-0001';
INSERT INTO mapa_problema_materia (problema_id, materia_id)
SELECT p.id, m.id FROM mapa_problemas p
  JOIN (SELECT id FROM materia WHERE tipo = 'Indicação' ORDER BY ano DESC, numero DESC LIMIT 1 OFFSET 1) m
 WHERE p.codigo = 'MC-0003';
INSERT INTO mapa_problema_materia (problema_id, materia_id)
SELECT p.id, m.id FROM mapa_problemas p
  JOIN (SELECT id FROM materia WHERE tipo = 'Indicação' ORDER BY ano DESC, numero DESC LIMIT 1 OFFSET 2) m
 WHERE p.codigo = 'MC-0004';
INSERT INTO mapa_problema_materia (problema_id, materia_id)
SELECT p.id, m.id FROM mapa_problemas p
  JOIN (SELECT id FROM materia WHERE tipo = 'Indicação' ORDER BY ano DESC, numero DESC LIMIT 1 OFFSET 3) m
 WHERE p.codigo = 'MC-0006';
INSERT INTO mapa_problema_materia (problema_id, materia_id)
SELECT p.id, m.id FROM mapa_problemas p
  JOIN (SELECT id FROM materia WHERE tipo = 'Indicação' ORDER BY ano DESC, numero DESC LIMIT 1 OFFSET 4) m
 WHERE p.codigo = 'MC-0008';
