-- Precios de Falabella Chile según la planilla que entregó la tienda (hecha con Gemini, 5 dic 2026).
-- Solo filas vendidas por Falabella con el mismo SKU que nuestro código corto. CMR = Internet cuando no hay descuento CMR extra.
-- 50U6QV, 55Q6QV y 55Q7QG no aparecen vendidos por Falabella: no se tocan.
UPDATE products p SET precio_internet = v.pi, precio_cmr = v.pc, updated_at = now()
FROM (VALUES
  ('80748821',  149990,  149990),  -- 32Q4SV
  ('80706534',  219990,  219990),  -- 43Q4SV
  ('80151530',  269990,  269990),  -- 43Q6QV
  ('80845333',  234990,  234990),  -- 50Q4SV
  ('80151539',  309990,  309990),  -- 50Q6QV
  ('80725432',  349990,  349990),  -- 50U6ESV
  ('80748815',  299990,  299990),  -- 55QD68SG
  ('80725428',  349990,  344990),  -- 55U6ESV
  ('80725430',  519990,  519990),  -- 55U7ESG
  ('80748816',  899990,  899990),  -- 55UR8SG
  ('80748818',  449990,  449990),  -- 65QD68SG
  ('80725429',  519990,  519990),  -- 65U6ESV
  ('80725431',  589990,  589990),  -- 65U7ESG
  ('80748817', 1039990, 1039990),  -- 65UR8SG
  ('80748819',  579990,  579990),  -- 75QD68SG
  ('80748820',  719990,  719990),  -- 75U6ESV
  ('80151540',  769990,  769990),  -- 85Q6QV
  ('17439035', 1279990, 1279990)   -- 100Q7QG
) AS v(id, pi, pc)
WHERE p.id = v.id;

-- Barras de sonido: el SKU de Falabella queda como código corto (habilita el enlace "Ver en Falabella").
UPDATE products p SET cod_corto = COALESCE(NULLIF(p.cod_corto, ''), v.sku), precio_internet = v.pi, precio_cmr = v.pc, updated_at = now()
FROM (VALUES
  ('HS1000', '80787128',  69990,  64990),
  ('HS2100', '80605493',  99990,  99990),
  ('HS3100', '80608122', 122990, 122990)
) AS v(modelo, sku, pi, pc)
WHERE p.modelo = v.modelo AND p.cat = 'audio';
