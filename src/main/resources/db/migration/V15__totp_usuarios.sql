-- Google Authenticator (TOTP) como segundo factor opcional.
-- totp_secret: secreto Base32 (NULL si nunca se configuró).
-- totp_habilitado: true cuando el usuario confirmó el primer código.
ALTER TABLE usuarios
    ADD COLUMN totp_secret VARCHAR(64),
    ADD COLUMN totp_habilitado BOOLEAN NOT NULL DEFAULT FALSE;
