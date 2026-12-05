// GET /api/report-data
import { isAuthed } from '../../lib/auth.js';
import { readLog } from '../../lib/log.js';

export const config = { path: '/api/report-data' };

export default async (request) => {
  if (!isAuthed(request)) return new Response(JSON.stringify({ error: 'locked' }), { status: 401, headers: { 'content-type': 'application/json' } });
  return new Response(JSON.stringify(readLog(request)), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};
