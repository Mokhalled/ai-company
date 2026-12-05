// GET /api/progress -> where the current run is, so the page can show the live stage
import { isAuthed } from '../../lib/auth.js';
import { dbGet } from '../../lib/store.js';

export const config = { path: '/api/progress' };

export default async (request) => {
  if (!isAuthed(request)) return new Response(JSON.stringify({ error: 'locked' }), { status: 401, headers: { 'content-type': 'application/json' } });
  const p = (await dbGet('progress')) || {};
  return new Response(JSON.stringify(p), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};
