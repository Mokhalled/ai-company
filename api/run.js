// POST /api/run  {task}  -> runs the whole company in one request and returns the result
import { isAuthed, runsToday, bumpRunsCookie, CAP } from '../lib/auth.js';
import { runTask, DEMO } from '../lib/company.js';
import { appendLog, entriesForRun } from '../lib/log.js';
import { applyRun, loadRooms, saveRooms, roomsCookie } from '../lib/rooms.js';

export const config = { maxDuration: 120 };

const json = (res, code, obj, cookie) => {
  const headers = { 'content-type': 'application/json; charset=utf-8' };
  if (cookie) headers['set-cookie'] = Array.isArray(cookie) ? cookie : [cookie];
  res.writeHead(code, headers);
  res.end(JSON.stringify(obj));
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!isAuthed(req)) return json(res, 401, { error: 'locked' });

  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 20000) break; }
  let task = '';
  try { task = String(JSON.parse(body).task || '').trim(); } catch {}
  if (!task) return json(res, 400, { error: 'task required' });
  if (runsToday(req) >= CAP) return json(res, 429, { error: `Daily limit reached (${CAP} runs a day). Try again tomorrow.` });

  try {
    const out = await runTask(task.slice(0, 2000));
    const next = applyRun(await loadRooms(req), out, task);
    await saveRooms(next);
    return json(res, 200, out, [bumpRunsCookie(req), appendLog(req, entriesForRun(out, task)), roomsCookie(next)]);
  } catch (e) {
    return json(res, 500, { error: e.message }, bumpRunsCookie(req));
  }
}
