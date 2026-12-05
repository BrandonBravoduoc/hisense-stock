import crypto from 'node:crypto';
import { send, readBody, makeToken } from './_lib.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  const pin = String(process.env.APP_PIN || '');
  if (!pin || !process.env.TOKEN_SECRET) return send(res, 500, { error: 'Falta configurar APP_PIN o TOKEN_SECRET' });
  let body; try { body = await readBody(req); } catch { return send(res, 400, { error: 'Solicitud inválida' }); }
  const given = String(body.pin || '');
  const a = crypto.createHash('sha256').update(given).digest(), b = crypto.createHash('sha256').update(pin).digest();
  if (!crypto.timingSafeEqual(a, b)) { await sleep(1200); return send(res, 401, { error: 'PIN incorrecto' }); }
  send(res, 200, { token: makeToken(30) });
}
