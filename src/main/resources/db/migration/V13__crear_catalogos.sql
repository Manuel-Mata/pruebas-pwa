CREATE TABLE ocupaciones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE puestos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE rangos_salariales (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    etiqueta VARCHAR(60) NOT NULL UNIQUE,
    monto_min NUMERIC(14,2) NOT NULL,
    monto_max NUMERIC(14,2),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO ocupaciones (nombre) VALUES
  ('Empleado'), ('Trabajador independiente'), ('Estudiante'),
  ('Jubilado'), ('Hogar'), ('Desempleado');

INSERT INTO puestos (nombre) VALUES
  ('Operativo'), ('Administrativo'), ('Supervisor'),
  ('Gerente'), ('Director'), ('Otro');

INSERT INTO rangos_salariales (etiqueta, monto_min, monto_max) VALUES
  ('Hasta $5,000',            0.00,      5000.00),
  ('$5,001 - $10,000',     5000.01,     10000.00),
  ('$10,001 - $20,000',   10000.01,     20000.00),
  ('$20,001 - $50,000',   20000.01,     50000.00),
  ('$50,001 - $100,000',  50000.01,    100000.00),
  ('Más de $100,000',    100000.01,         NULL);
