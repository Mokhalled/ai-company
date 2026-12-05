// GET /api/progress?job=ID -> المرحلة الحالية، والنتيجة لما تخلص
import { isAuthed } from '../../lib/auth.js';
import { dbGet } from '../../lib/store.js';

export const config = { path: '/api/progress' };

export default async (request) => {
  if (!isAuthed(request)) return new Response(JSON.stringify({ error: 'locked' }), { status: 401, headers: { 'content-type': 'application/json' } });
  const job = new URL(request.url).searchParams.get('job') || '';
  const p = (await dbGet('progress')) || {};
  const out = { stage: p.job && job && p.job !== job ? '' : (p.stage || ''), job: p.job || '', status: 'running' };
  if (!job || p.job === job) {
    const last = (await dbGet('job:last')) || null;
    if (last && (!job || last.job === job)) {
      out.status = last.status || 'running';
      if (last.status === 'done') { out.result = last.result || ''; out.events = last.events || []; }
      if (last.status === 'error') out.error = last.error || 'فشلت المهمة.';
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};
