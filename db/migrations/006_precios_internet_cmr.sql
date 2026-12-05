-- Tres precios por producto: tienda (columna precio, el que se usa al vender), internet y CMR (Falabella).
ALTER TABLE products ADD COLUMN IF NOT EXISTS precio_internet integer CHECK (precio_internet >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS precio_cmr integer CHECK (precio_cmr >= 0);

-- Precios leídos de falabella.com (copias del 26 nov al 3 dic 2026; 43Q4SV de oct). Se editan en "Precios" de la app.
-- Sin valor = agotado en Falabella o sin oferta CMR.
UPDATE products p SET precio_internet = v.pi, precio_cmr = v.pc, updated_at = now()
FROM (VALUES
  ('17439035', 1279990, NULL::int),  -- 100Q7QG
  ('80748821',  149990, NULL),       -- 32Q4SV
  ('80706534',  214990, NULL),       -- 43Q4SV
  ('80151530',  269990, NULL),       -- 43Q6QV
  ('80845333',  234990, NULL),       -- 50Q4SV
  ('80151539',  309990, NULL),       -- 50Q6QV
  ('80725432',  349990, NULL),       -- 50U6ESV
  ('80748815',  319990, NULL),       -- 55QD68SG
  ('80725428',  369990, 359990),     -- 55U6ESV
  ('80725430',  519990, NULL),       -- 55U7ESG
  ('80748816',  899990, NULL),       -- 55UR8SG
  ('80748818',  449990, NULL),       -- 65QD68SG
  ('80725429',  519990, NULL),       -- 65U6ESV
  ('80725431',  589990, NULL),       -- 65U7ESG
  ('80748817', 1039990, NULL),       -- 65UR8SG
  ('80748819',  599990, 589990),     -- 75QD68SG
  ('80748820',  719990, NULL),       -- 75U6ESV
  ('80151540',  769990, NULL)        -- 85Q6QV
) AS v(id, pi, pc)
WHERE p.id = v.id;
