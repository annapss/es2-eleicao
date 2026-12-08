CREATE TABLE IF NOT EXISTS voto_pendente (
    eleitor_id    INTEGER NOT NULL REFERENCES eleitor (usuario_id) ON DELETE CASCADE,
    eleicao_id    INTEGER NOT NULL REFERENCES eleicao (id),
    cargo_id      INTEGER NOT NULL REFERENCES cargo (id),
    candidato_id  INTEGER,
    tipo          TEXT NOT NULL DEFAULT 'NOMINAL',
    registrado_em TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (eleitor_id, eleicao_id, cargo_id),
    CHECK ((tipo = 'NOMINAL' AND candidato_id IS NOT NULL)
        OR (tipo IN ('BRANCO', 'NULO') AND candidato_id IS NULL)),
    FOREIGN KEY (candidato_id, eleicao_id, cargo_id)
        REFERENCES candidato (id, eleicao_id, cargo_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS voto (
    id           TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    eleicao_id   INTEGER NOT NULL REFERENCES eleicao (id),
    cargo_id     INTEGER NOT NULL REFERENCES cargo (id),
    candidato_id INTEGER,
    tipo         TEXT NOT NULL DEFAULT 'NOMINAL',
    CHECK ((tipo = 'NOMINAL' AND candidato_id IS NOT NULL)
        OR (tipo IN ('BRANCO', 'NULO') AND candidato_id IS NULL)),
    FOREIGN KEY (candidato_id, eleicao_id, cargo_id)
        REFERENCES candidato (id, eleicao_id, cargo_id)
);

CREATE INDEX IF NOT EXISTS ix_voto_apuracao ON voto (eleicao_id, cargo_id, candidato_id);

CREATE VIEW IF NOT EXISTS vw_apuracao AS
SELECT  c.eleicao_id,
        c.cargo_id,
        cg.nome       AS cargo,
        cg.ordem      AS cargo_ordem,
        c.id          AS candidato_id,
        c.numero,
        c.nome        AS candidato,
        c.data_nascimento AS data_nascimento,
        p.sigla       AS partido,
        COUNT(v.id)   AS total_votos
FROM    candidato c
JOIN    cargo   cg ON cg.id = c.cargo_id
JOIN    partido p  ON p.id  = c.partido_id
LEFT JOIN voto  v  ON v.candidato_id = c.id
GROUP BY c.eleicao_id, c.cargo_id, cg.nome, cg.ordem, c.id, c.numero, c.nome, c.data_nascimento, p.sigla;
