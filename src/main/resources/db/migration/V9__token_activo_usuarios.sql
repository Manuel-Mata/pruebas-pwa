-- Fase 4: Sesión activa única.
-- Guardamos el último JWT emitido; JwtAuthFilter lo compara en cada petición.
-- NULL = el usuario nunca ha iniciado sesión (estado válido tras registrarse).
ALTER TABLE usuarios
    ADD COLUMN token_activo TEXT;
