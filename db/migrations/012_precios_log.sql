-- Historial de cambios de precio aplicados automáticamente desde falabella.com.
CREATE TABLE IF NOT EXISTS precios_log (
  id         bigserial PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id),
  modelo     text NOT NULL,
  oferta     text NOT NULL,          -- 'Falabella' o 'Hisense'
  pi_antes   integer, pi integer,    -- precio internet antes / ahora
  pc_antes   integer, pc integer,    -- precio CMR antes / ahora
  at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS precios_log_at ON precios_log (at DESC);
