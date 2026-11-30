CREATE TABLE otp_verificacion (
    id                BIGSERIAL       PRIMARY KEY,
    usuario_id        BIGINT          NOT NULL,
    codigo            VARCHAR(6)      NOT NULL,
    expira_en         TIMESTAMP       NOT NULL,
    usado             BOOLEAN         NOT NULL DEFAULT FALSE,
    intentos_fallidos INT             NOT NULL DEFAULT 0,
    creado_en         TIMESTAMP       NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_otp_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_otp_usuario_id ON otp_verificacion(usuario_id);
CREATE INDEX idx_otp_codigo     ON otp_verificacion(codigo);
