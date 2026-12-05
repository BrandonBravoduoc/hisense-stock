-- Códigos largos (EAN-13 de Hisense, prefijo 694) leídos de la hoja de productos de la tienda, 5 dic 2026.
-- Todos validados con su dígito verificador. Los códigos internos 208… de la hoja no se usan.
-- 50U6QV = 6942351422039 (confirmado por la tienda). 50Q6QV solo tiene el código interno 2080151539008: queda sin código largo.
UPDATE products p SET cod_largo = v.ean, updated_at = now()
FROM (VALUES
  ('80845333', '6942351427751'),  -- 50Q4SV
  ('80151536', '6942351422039'),  -- 50U6QV
  ('80725432', '6942351427850'),  -- 50U6ESV
  ('80151532', '6942351421797'),  -- 55Q6QV
  ('80151543', '6942351422619'),  -- 55Q7QG
  ('80748815', '6942351440316'),  -- 55QD68SG
  ('80725428', '6942351427843'),  -- 55U6ESV
  ('80725430', '6942351427812'),  -- 55U7ESG
  ('80748816', '6942351439860'),  -- 55UR8SG
  ('80748818', '6942351440309'),  -- 65QD68SG
  ('80725429', '6942351427836'),  -- 65U6ESV
  ('80725431', '6942351427805'),  -- 65U7ESG
  ('80748817', '6942351439853'),  -- 65UR8SG
  ('80748819', '6942351440071'),  -- 75QD68SG
  ('80748820', '6942351427829'),  -- 75U6ESV
  ('80151540', '6942351421551'),  -- 85Q6QV
  ('17439035', '6942351414188')   -- 100Q7QG
) AS v(id, ean)
WHERE p.id = v.id;
