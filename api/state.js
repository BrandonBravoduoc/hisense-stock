import { db, send, checkToken, loadState } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Método no permitido' });
  if (!checkToken(req)) return send(res, 401, { error: 'Sesión no válida' });
  try { send(res, 200, await loadState(db())); }
  catch (e) { console.error(e); send(res, 500, { error: 'No se pudo leer la base de datos' }); }
}
