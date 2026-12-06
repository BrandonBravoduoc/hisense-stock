-- Pago con tarjeta CMR: la venta guarda si se aplicó el descuento CMR y cuánto fue (total de la venta).
ALTER TABLE sales ADD COLUMN IF NOT EXISTS cmr boolean NOT NULL DEFAULT false;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS dcmr integer NOT NULL DEFAULT 0 CHECK (dcmr >= 0);
