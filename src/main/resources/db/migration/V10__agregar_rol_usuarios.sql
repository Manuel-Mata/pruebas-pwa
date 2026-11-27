-- Rol de autorización del usuario (USER por defecto). ADMIN se asigna por seed/gestión.
ALTER TABLE usuarios
    ADD COLUMN rol VARCHAR(20) NOT NULL DEFAULT 'USER';
