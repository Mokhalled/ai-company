// POST /api/run
import { isAuthed, runsToday, bumpRunsCookie, CAP } from '../../lib/auth.js';
import { runTask } from '../../lib/company.js';
import { appendLog, entriesForRun } from '../../lib/log.js';
import { applyRun, loadRooms, saveRooms, roomsCookie } from '../../lib/rooms.js';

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
  if (runsToday(request) >= CAP) return json(429, { error: `Daily limit reached (${CAP} runs a day). Try again tomorrow.` });
  try {
    const out = await runTask(task.slice(0, 2000));
    const next = applyRun(await loadRooms(request), out, task);
    await saveRooms(next);
    return json(200, out, [bumpRunsCookie(request), appendLog(request, entriesForRun(out, task)), roomsCookie(next)]);
  } catch (e) {
    return json(500, { error: e.message }, [bumpRunsCookie(request)]);
  }
};
