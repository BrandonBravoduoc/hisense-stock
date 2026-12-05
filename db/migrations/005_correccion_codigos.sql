-- Corrección de la migración 004 con los códigos dictados por la tienda (5 dic 2026), validados con su dígito verificador.
UPDATE products p SET cod_largo = v.ean, updated_at = now()
FROM (VALUES
  ('80151536', '6942351422039'),  -- 50U6QV (en la 004 quedó por error en el 50Q6QV)
  ('80151539', '2080151539008'),  -- 50Q6QV: código interno de la tienda
  ('80151540', '6942351422107')   -- 85Q6QV (la 004 tenía 6942351421551, mal leído de la foto)
) AS v(id, ean)
WHERE p.id = v.id;
