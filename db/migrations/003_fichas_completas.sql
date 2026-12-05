-- Fichas completas: procesador, RAM, almacenamiento, Dolby Atmos, audio, subwoofer y Devialet.
-- Fuentes: fichas técnicas oficiales de Hisense Centroamérica (hisensecac.com), Hisense Perú y Hisense Chile (diciembre 2026).

UPDATE products SET ficha = ficha || jsonb_build_object(
  'proc','Hi-View AI Engine RGB · MediaTek Pentonic 800 (MT9655), 4 núcleos Cortex-A73 a 1,8 GHz',
  'ram','4 GB','rom','32 GB','dv','Sí (Dolby Vision IQ)','atmos','Sí (también DTS Virtual:X)',
  'audio','2.1.2 · 50 W (2 × 10 W + subwoofer 20 W + 2 × 5 W hacia arriba)','subw','Sí, integrado de 20 W',
  'devialet','Sí, sonido afinado por Devialet (Tuned by Devialet)'), updated_at = now()
WHERE modelo ~ 'UR8SG$';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'ilum','Mini LED Full Array con atenuación local (192 zonas en 55" según Hisense Centroamérica)',
  'proc','Hi-View AI Engine · 4 núcleos Cortex-A73 a 1,39 GHz','ram','3 GB','rom','32 GB',
  'dv','Sí (Dolby Vision IQ)','atmos','Sí','audio','2.1 · 40 W (2 × 10 W + subwoofer 20 W)','subw','Sí, integrado de 20 W',
  'devialet','Sí, según Hisense Perú ("Devialet tuned"); Hisense Chile no lo menciona'), updated_at = now()
WHERE modelo ~ 'U7ESG$';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'proc','Hi-View Engine · 4 núcleos Cortex-A55 a 1,53 GHz','ram','2 GB','rom','8 GB',
  'dv','Sí (Dolby Vision IQ)','atmos','Sí','audio','2.0 · 20 W (2 × 10 W) según Hisense Centroamérica; Hisense Colombia indica 2 × 18 W','subw','No','devialet','No'), updated_at = now()
WHERE modelo ~ 'U6ESV$';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'proc','Hi-View Engine (Hisense no publica el chip)','ram','No publicado','rom','No publicado',
  'dv','Sí','atmos','Sí','audio','2.0 · 20 W (2 × 10 W)','subw','No','devialet','No'), updated_at = now()
WHERE modelo ~ 'U6QV$';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'ilum','Direct LED (Full Array), sin atenuación local',
  'proc','Hi-View AI Engine (Hisense no publica el chip)','ram','No publicado','rom','No publicado',
  'dv','Sí (Dolby Vision IQ)','atmos','Sí','audio','2.0 · 24 W (2 × 12 W)','subw','No','devialet','No'), updated_at = now()
WHERE modelo = '55Q7QG';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'ilum','Direct LED (Full Array), sin atenuación local',
  'proc','Hi-View AI Engine (Hisense no publica el chip)','ram','No publicado','rom','No publicado',
  'dv','Sí (Dolby Vision IQ)','atmos','Sí','audio','2.1 · 75 W (50 W principales + subwoofer 25 W)','subw','Sí, integrado de 25 W','devialet','No'), updated_at = now()
WHERE modelo = '100Q7QG';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'ilum','Direct LED (DLED), sin atenuación local',
  'proc','4 núcleos Cortex-A55 a 1,53 GHz','ram','2 GB','rom','32 GB',
  'dv','Sí','atmos','Sí','audio','2.0 · 20 W (2 × 10 W)','subw','No','devialet','No',
  'nota','Corregido: 3 HDMI según Hisense Chile y Perú (Hisense Centroamérica indica 4 en 65"). Pantalla antirreflejo'), updated_at = now()
WHERE modelo ~ 'QD68SG$';

UPDATE products SET ficha = ficha || jsonb_build_object(
  'ilum','Direct LED (DLED), sin atenuación local (ficha oficial de Hisense)',
  'proc','MediaTek MT9603 · 4 núcleos Cortex-A55 a 1,53 GHz','ram','1,5 GB','rom','8 GB',
  'dv','Sí (sin Dolby Vision IQ)','atmos','Sí','subw','No','devialet','No'), updated_at = now()
WHERE modelo ~ 'Q6QV$';
UPDATE products SET ficha = ficha || jsonb_build_object('audio','2.0 · 14 W (2 × 7 W)') WHERE modelo = '43Q6QV';
UPDATE products SET ficha = ficha || jsonb_build_object('audio','2.0 · 16 W (2 × 8 W)') WHERE modelo IN ('50Q6QV','55Q6QV','85Q6QV');

UPDATE products SET ficha = ficha || jsonb_build_object(
  'ilum','Direct LED (Full Array), sin atenuación local',
  'proc','Hisense no publica el chip','ram','No publicado','rom','No publicado',
  'dv','No (solo HDR10)','atmos','No (DTS Virtual:X)','subw','No','devialet','No'), updated_at = now()
WHERE modelo ~ 'Q4SV$';
UPDATE products SET ficha = ficha || jsonb_build_object('audio','2.0 · 12 W (2 × 6 W)') WHERE modelo = '32Q4SV';
UPDATE products SET ficha = ficha || jsonb_build_object('audio','2.0 · 14 W (2 × 7 W)') WHERE modelo IN ('43Q4SV','50Q4SV');
