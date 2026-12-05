-- Datos generales de la app (clave → valor), p. ej. la fecha de la última revisión de precios en Falabella.
CREATE TABLE IF NOT EXISTS info (
  k          text PRIMARY KEY,
  v          text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO info (k, v) VALUES ('precios_falabella_al', '2026-12-05T17:24:00-03:00') ON CONFLICT (k) DO NOTHING;
