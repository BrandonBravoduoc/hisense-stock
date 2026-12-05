-- Precios en vivo de falabella.com (5 dic 2026, revisados en el navegador de la tienda). Fuente: db/data/falabella-2026-12-05.tsv
-- Oferta principal (vendido por Falabella) en precio_internet / precio_cmr; oferta de la tienda oficial Hisense en ficha.h.
-- Sin CMR = sin descuento CMR extra (queda vacío). El precio tienda de los modelos existentes no se toca.

UPDATE products p SET precio_internet = v.pi::int, precio_cmr = v.pc::int, updated_at = now()
FROM (VALUES
  ('17439035', 1279990, NULL),  -- 100Q7QG
  ('80151530', 269990, NULL),  -- 43Q6QV
  ('80151539', 309990, NULL),  -- 50Q6QV
  ('80151540', 769990, NULL),  -- 85Q6QV
  ('80706534', 219990, NULL),  -- 43Q4SV
  ('80725428', 349990, 344990),  -- 55U6ESV
  ('80725429', 519990, NULL),  -- 65U6ESV
  ('80725430', 519990, NULL),  -- 55U7ESG
  ('80725431', 589990, NULL),  -- 65U7ESG
  ('80725432', 349990, NULL),  -- 50U6ESV
  ('80748815', 299990, NULL),  -- 55QD68SG
  ('80748816', 899990, NULL),  -- 55UR8SG
  ('80748817', 1039990, NULL),  -- 65UR8SG
  ('80748818', 449990, NULL),  -- 65QD68SG
  ('80748819', 579990, NULL),  -- 75QD68SG
  ('80748820', 719990, NULL),  -- 75U6ESV
  ('80748821', 149990, NULL),  -- 32Q4SV
  ('80845333', 234990, NULL)  -- 50Q4SV
) AS v(id, pi, pc)
WHERE p.id = v.id;

-- Barras de sonido: SKU de Falabella como código corto (si no tenían) y precios.
UPDATE products p SET cod_corto = COALESCE(NULLIF(p.cod_corto, ''), v.sku), precio_internet = v.pi::int, precio_cmr = v.pc::int, updated_at = now()
FROM (VALUES
  ('HS2100', '80605493', 99990, NULL),
  ('HS3100', '80608122', 122990, NULL),
  ('HS1000', '80787128', 69990, 64990)
) AS v(modelo, sku, pi, pc)
WHERE p.modelo = v.modelo AND p.cat = 'audio';

-- Oferta de la tienda oficial Hisense para modelos que ya estaban.
UPDATE products SET ficha = ficha || '{"h": {"sku": "152164053", "pid": "152164052", "pi": 234990, "pc": 229990}}'::jsonb, updated_at = now() WHERE id = '80845333';  -- 50Q4SV
UPDATE products SET ficha = ficha || '{"h": {"sku": "145544767", "pid": "145544766", "pi": 399990, "pc": 319990}}'::jsonb, updated_at = now() WHERE id = '80151532';  -- 55Q6QV

-- Modelos que se venden en falabella.com (Falabella o tienda Hisense) y no estaban en la app. Precio tienda = precio internet.
INSERT INTO products (id, modelo, cat, cod_corto, cod_largo, ficha, precio, precio_internet, precio_cmr, stock, dev, min) VALUES
  ('80655119', '116UX', 'tv', '80655119', NULL, '{"tec": "RGB Mini LED", "res": "4K UHD", "so": "Google TV", "nota": "Ficha por completar"}'::jsonb, 9739990, 9739990, NULL, 0, 0, 2),
  ('80151538', '32A4NV', 'tv', '80151538', NULL, '{"tec": "LED", "res": "HD", "h": {"sku": "145544749", "pid": "145544748", "pi": 149990, "pc": null}, "nota": "Ficha por completar"}'::jsonb, 249990, 249990, NULL, 0, 0, 2),
  ('145544751', '40A4NV', 'tv', '145544751', NULL, '{"tec": "LED", "res": "Full HD", "vend": "Hisense", "pid": "145544750", "nota": "Ficha por completar"}'::jsonb, 189990, 189990, 179990, 0, 0, 2),
  ('145544769', '65Q6QV', 'tv', '145544769', NULL, '{"tec": "QLED", "res": "4K UHD", "vend": "Hisense", "pid": "145544768", "nota": "Ficha por completar"}'::jsonb, 449990, 449990, 419990, 0, 0, 2),
  ('148445587', '40Q4SV', 'tv', '148445587', NULL, '{"tec": "QLED", "res": "Full HD", "vend": "Hisense", "pid": "148445586", "nota": "Ficha por completar"}'::jsonb, 199990, 199990, 189990, 0, 0, 2),
  ('152115508', '43QD5SV', 'tv', '152115508', NULL, '{"tec": "Hi-QLED", "res": "4K UHD", "vend": "Hisense", "pid": "152115507", "nota": "Ficha por completar"}'::jsonb, 239990, 239990, 229990, 0, 0, 2),
  ('152266116', '50QD5SV', 'tv', '152266116', NULL, '{"tec": "Hi-QLED", "res": "4K UHD", "vend": "Hisense", "pid": "152266115", "nota": "Ficha por completar"}'::jsonb, 279990, 279990, 269990, 0, 0, 2),
  ('153100704', '58Q6QV', 'tv', '153100704', NULL, '{"tec": "QLED", "res": "4K UHD", "vend": "Hisense", "pid": "153100703", "nota": "Ficha por completar"}'::jsonb, 329990, 329990, 319990, 0, 0, 2),
  ('154803544', '75U7ESG', 'tv', '154803544', NULL, '{"tec": "Mini LED", "res": "4K UHD", "so": "Google TV", "vend": "Hisense", "pid": "154803543", "nota": "Ficha por completar"}'::jsonb, 829990, 829990, 819990, 0, 0, 2),
  ('144947329', '98Q6QG', 'tv', '144947329', NULL, '{"tec": "QLED", "res": "4K UHD", "so": "Google TV", "hz": "144 Hz", "vend": "Hisense", "pid": "144947328", "nota": "Ficha por completar"}'::jsonb, 1199990, 1199990, 1149990, 0, 0, 2),
  ('158690596', '85U7ESG', 'tv', '158690596', NULL, '{"tec": "Mini LED", "res": "4K UHD", "vend": "Hisense", "pid": "158690590", "nota": "Ficha por completar"}'::jsonb, 999990, 999990, 949990, 0, 0, 2)
ON CONFLICT (id) DO NOTHING;

-- No aparecen a la venta en falabella.com (agotados): sin precio internet/CMR.
UPDATE products SET precio_internet = NULL, precio_cmr = NULL, updated_at = now() WHERE id IN ('80151536', '80151532', '80151543');  -- 50U6QV, 55Q6QV, 55Q7QG
