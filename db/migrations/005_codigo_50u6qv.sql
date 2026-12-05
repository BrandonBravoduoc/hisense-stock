-- Corrección de la migración 004: el código 6942351422039 es del 50U6QV (confirmado por la tienda), no del 50Q6QV.
-- El 50Q6QV solo tiene el código interno 2080151539008, así que queda sin código largo por ahora.
UPDATE products SET cod_largo = '6942351422039', updated_at = now() WHERE id = '80151536';  -- 50U6QV
UPDATE products SET cod_largo = NULL, updated_at = now() WHERE id = '80151539' AND cod_largo = '6942351422039';  -- 50Q6QV
