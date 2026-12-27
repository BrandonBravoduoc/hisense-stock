-- 75U7ESG y 85U7ESG ya estaban en la app (solo internet) con la oferta de la tienda Hisense en falabella.com.
-- Ahora Falabella también los vende con su propio SKU (80913963 y 80913964). Para no duplicar modelos:
-- la oferta de Falabella pasa a ser la principal (código corto, precio internet/CMR) y la de la tienda Hisense
-- queda en ficha.h, igual que en los demás modelos con dos ofertas. Siguen siendo solo internet.
UPDATE products SET
  ficha = (ficha - 'vend' - 'pid') || jsonb_build_object('vend', 'Falabella', 'pid', '80913963',
          'h', jsonb_build_object('sku', cod_corto, 'pid', ficha->>'pid', 'pi', precio_internet, 'pc', precio_cmr)),
  cod_corto = '80913963', precio_internet = 1039990, precio_cmr = NULL, updated_at = now()
WHERE id = '154803544' AND cod_corto = '154803544';

UPDATE products SET
  ficha = (ficha - 'vend' - 'pid') || jsonb_build_object('vend', 'Falabella', 'pid', '80913964',
          'h', jsonb_build_object('sku', cod_corto, 'pid', ficha->>'pid', 'pi', precio_internet, 'pc', precio_cmr)),
  cod_corto = '80913964', precio_internet = 1599990, precio_cmr = NULL, updated_at = now()
WHERE id = '158690596' AND cod_corto = '158690596';
