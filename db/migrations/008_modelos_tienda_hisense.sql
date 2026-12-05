-- Modelos vendidos por la tienda oficial Hisense dentro de falabella.com (también suman a la meta).
-- Fuente: planilla de precios de la tienda (Gemini, 5 dic 2026). Código corto = SKU de Falabella.
-- Ficha mínima (lo que dice el nombre del producto); el resto queda por completar. Precio tienda = precio internet.
INSERT INTO products (id, modelo, cat, cod_corto, cod_largo, ficha, precio, precio_internet, precio_cmr, stock, dev, min) VALUES
  ('145544749', '32A4NV',  'tv', '145544749', NULL, '{"tec":"LED","res":"HD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  149990,  149990,  149990, 0, 0, 2),
  ('145544751', '40A4NV',  'tv', '145544751', NULL, '{"tec":"LED","res":"Full HD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  189990,  189990,  179990, 0, 0, 2),
  ('148445587', '40Q4SV',  'tv', '148445587', NULL, '{"tec":"QLED","res":"Full HD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  199990,  199990,  189990, 0, 0, 2),
  ('152115508', '43QD5SV', 'tv', '152115508', NULL, '{"tec":"Hi-QLED","res":"4K UHD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  239990,  239990,  229990, 0, 0, 2),
  ('152266116', '50QD5SV', 'tv', '152266116', NULL, '{"tec":"Hi-QLED","res":"4K UHD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  279990,  279990,  269990, 0, 0, 2),
  ('153100704', '58Q6QV',  'tv', '153100704', NULL, '{"tec":"QLED","res":"4K UHD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  329990,  329990,  319990, 0, 0, 2),
  ('145544769', '65Q6QV',  'tv', '145544769', NULL, '{"tec":"QLED","res":"4K UHD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  449990,  449990,  419990, 0, 0, 2),
  ('154803544', '75U7ESG', 'tv', '154803544', NULL, '{"tec":"Mini LED","res":"4K UHD","so":"Google TV","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  829990,  829990,  819990, 0, 0, 2),
  ('158690596', '85U7ESG', 'tv', '158690596', NULL, '{"tec":"Mini LED","res":"4K UHD","vend":"Hisense","nota":"Ficha por completar"}'::jsonb,  999990,  999990,  949990, 0, 0, 2),
  -- 98Q6QG: la planilla trae internet $119.990, que no cuadra con CMR $1.149.990 y normal $1.499.990. Queda sin precio tienda/internet para revisarlo.
  ('144947329', '98Q6QG',  'tv', '144947329', NULL, '{"tec":"QLED","res":"4K UHD","hz":"144 Hz","so":"Google TV","vend":"Hisense","nota":"Ficha por completar; revisar precio"}'::jsonb, 0, NULL, 1149990, 0, 0, 2)
ON CONFLICT (id) DO NOTHING;

-- Modelos que ya estaban y también tienen un SKU vendido por Hisense: se guarda en la ficha (skuh) para el enlace y la búsqueda.
UPDATE products SET ficha = ficha || '{"skuh":"145544767"}'::jsonb,
  precio_internet = COALESCE(precio_internet, 319990), precio_cmr = COALESCE(precio_cmr, 319990), updated_at = now()
WHERE id = '80151532';  -- 55Q6QV (agotado en la ficha de Falabella; Hisense lo vende a $319.990)
UPDATE products SET ficha = ficha || '{"skuh":"152164053"}'::jsonb, updated_at = now()
WHERE id = '80845333';  -- 50Q4SV (Hisense: CMR $229.990, internet $234.990)
