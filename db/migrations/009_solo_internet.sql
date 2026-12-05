-- Modelos que solo se venden por internet (agregados en la 007): la tarjeta no muestra precio tienda.
UPDATE products SET ficha = ficha || '{"web": true}'::jsonb, updated_at = now()
WHERE id IN ('80655119', '80151538', '145544751', '145544769', '148445587', '152115508', '152266116', '153100704', '154803544', '144947329', '158690596');
-- 116UX, 32A4NV, 40A4NV, 65Q6QV, 40Q4SV, 43QD5SV, 50QD5SV, 58Q6QV, 75U7ESG, 98Q6QG, 85U7ESG
