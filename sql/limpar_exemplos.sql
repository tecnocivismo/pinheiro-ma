-- Remove os 8 casos de exemplo, seus vínculos e ações fictícias
-- identificadas pela fonte reservada exemplo.invalid.
-- Não toca nas tabelas de leis (materia, vereador, proposicoes etc.).

DELETE FROM mapa_opinioes
 WHERE acao_id IN (SELECT id FROM mapa_acoes
                    WHERE fonte_url LIKE 'https://exemplo.invalid/%');
DELETE FROM mapa_acoes
 WHERE fonte_url LIKE 'https://exemplo.invalid/%';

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
