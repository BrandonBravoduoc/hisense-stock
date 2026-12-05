-- Proyectores láser Hisense (también suman a la meta). Códigos de la hoja de productos de la tienda;
-- precios de falabella.com (5 dic 2026, sin precio CMR visible); fichas de Hisense (hisense.cl, hisense.es, hisensecac.com).
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_cat_check;
ALTER TABLE products ADD CONSTRAINT products_cat_check CHECK (cat IN ('tv', 'audio', 'proy'));

INSERT INTO products (id, modelo, cat, cod_corto, cod_largo, ficha, precio, precio_internet, precio_cmr, stock, dev, min) VALUES
  ('80668258', 'M2 PRO', 'proy', '80668258', '6942351423036', '{
     "nombre": "Proyector láser 4K UHD M2 Pro", "tec": "Láser triple color (TriChroma)", "brillo": "1.300 lúmenes ANSI",
     "res": "4K UHD (3840 × 2160)", "tam": "65\" a 200\"", "hdr": "Dolby Vision, HDR10+, HDR10, HLG", "audio": "2 × 10 W, Dolby Audio",
     "zoom": "Zoom óptico, autoenfoque y corrección trapezoidal", "hz": "4K 60 Hz · Full HD 240 Hz", "so": "VIDAA",
     "conex": "1 HDMI 2.1 (eARC), 1 USB, Wi-Fi, Bluetooth", "nota": "Ficha Hisense España / Falabella"}'::jsonb,
   1099990, 1099990, NULL, 0, 0, 1),
  ('80668261', 'C2 ULTRA', 'proy', '80668261', '6942351409405', '{
     "nombre": "Proyector láser 4K UHD C2 Ultra", "tec": "Láser triple color (TriChroma)", "brillo": "3.000 lúmenes ANSI",
     "res": "4K UHD (3840 × 2160)", "tam": "65\" a 300\"", "hdr": "Dolby Vision, HDR10+, HDR10, HLG",
     "audio": "JBL 2.1: 2 × 10 W + subwoofer 20 W", "zoom": "Zoom óptico 1,67× (relación de tiro 0,9–1,5:1), base giratoria",
     "hz": "4K 60 Hz · hasta 240 Hz", "so": "VIDAA", "conex": "2 HDMI (1 × 2.1 eARC), 2 USB, LAN, Wi-Fi, Bluetooth",
     "nota": "Agotado en falabella.com al 5 dic 2026"}'::jsonb,
   0, NULL, NULL, 0, 0, 1),
  ('80875311', 'P1', 'proy', '80875311', '6942351441245', '{
     "nombre": "Proyector láser portátil P1", "tec": "Láser triple color (RGB)", "brillo": "1.000 lúmenes ANSI",
     "res": "2K (2560 × 1440)", "tam": "65\" a 150\"", "audio": "Parlantes integrados", "zoom": "Zoom óptico 1,3×, autoenfoque y corrección trapezoidal",
     "bat": "20.000 mAh (hasta 2,5 h de video)", "so": "VIDAA", "conex": "1 HDMI, 1 USB, Wi-Fi", "peso": "2,1 kg",
     "nota": "Ficha hisense.cl / Falabella"}'::jsonb,
   959990, 959990, NULL, 0, 0, 1)
ON CONFLICT (id) DO NOTHING;
