// POST /api/run -> يبدأ المهمة في الخلفية ويرجع فورًا، والصفحة تتابع المراحل
import { isAuthed, runsToday, runsUsed, recordRun, bumpRunsCookie, CAP } from '../../lib/auth.js';
import { signJob, newJobId } from '../../lib/job.js';

export const config = { path: '/api/run' };

const json = (status, obj, cookies = []) => {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8' });
  for (const c of cookies) headers.append('set-cookie', c);
  return new Response(JSON.stringify(obj), { status, headers });
};

export default async (request) => {
  if (request.method !== 'POST') return json(405, { error: 'POST only' });
  if (!isAuthed(request)) return json(401, { error: 'locked' });
  let task = '';
  try { task = String((await request.json()).task || '').trim(); } catch {}
  if (!task) return json(400, { error: 'task required' });
  if ((await runsUsed(request)) >= CAP) return json(429, { error: `Daily limit reached (${CAP} runs a day). Try again tomorrow.` });

  const jobId = newJobId();
  await recordRun(request, jobId);
  const token = signJob({ t: task.slice(0, 2000), j: jobId, e: Date.now() + 15 * 60 * 1000 });
  try {
    const bg = new URL('/.netlify/functions/runjob-background', request.url);
    await fetch(bg, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
  } catch (e) {
    return json(500, { error: 'تعذر بدء المهمة. جرّب مرة أخرى.' }, [bumpRunsCookie(request)]);
  }
  return json(200, { jobId, started: true }, [bumpRunsCookie(request)]);
};
