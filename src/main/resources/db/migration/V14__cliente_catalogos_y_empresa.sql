-- Nuevas FKs
ALTER TABLE clientes ADD COLUMN ocupacion_id      BIGINT;
ALTER TABLE clientes ADD COLUMN puesto_id         BIGINT;
ALTER TABLE clientes ADD COLUMN rango_salarial_id BIGINT;

-- Backfill de filas existentes (a un valor por defecto del catálogo)
UPDATE clientes SET ocupacion_id      = (SELECT id FROM ocupaciones       ORDER BY id LIMIT 1) WHERE ocupacion_id IS NULL;
UPDATE clientes SET puesto_id         = (SELECT id FROM puestos           ORDER BY id LIMIT 1) WHERE puesto_id IS NULL;
UPDATE clientes SET rango_salarial_id = (SELECT id FROM rangos_salariales ORDER BY id LIMIT 1) WHERE rango_salarial_id IS NULL;

-- Restricciones
ALTER TABLE clientes ALTER COLUMN ocupacion_id      SET NOT NULL;
ALTER TABLE clientes ALTER COLUMN puesto_id         SET NOT NULL;
ALTER TABLE clientes ALTER COLUMN rango_salarial_id SET NOT NULL;
ALTER TABLE clientes ADD CONSTRAINT fk_cliente_ocupacion FOREIGN KEY (ocupacion_id)      REFERENCES ocupaciones(id);
ALTER TABLE clientes ADD CONSTRAINT fk_cliente_puesto    FOREIGN KEY (puesto_id)         REFERENCES puestos(id);
ALTER TABLE clientes ADD CONSTRAINT fk_cliente_rango     FOREIGN KEY (rango_salarial_id) REFERENCES rangos_salariales(id);

-- Empresa opcional; se retiran ocupación texto e ingreso numérico
ALTER TABLE clientes ALTER COLUMN empresa DROP NOT NULL;
ALTER TABLE clientes DROP COLUMN ocupacion;
ALTER TABLE clientes DROP COLUMN ingreso_mensual;
