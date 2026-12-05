// POST /api/run
import { isAuthed, runsToday, bumpRunsCookie, CAP } from '../../lib/auth.js';
import { runTask } from '../../lib/company.js';
import { appendLog, entriesForRun } from '../../lib/log.js';
import { applyRun, loadRooms, saveRooms, roomsCookie, loadManager, loadPrivate } from '../../lib/rooms.js';
import { loadMemory, rememberRun, saveMemory } from '../../lib/memory.js';
import { dbPut } from '../../lib/store.js';

export const config = { path: '/api/run', maxDuration: 60 };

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
    const mem = await loadMemory();
    const out = await runTask(task.slice(0, 2000), {
      memory: mem,
      onStage: (stage) => { dbPut('progress', { stage, at: Date.now() }).catch(() => {}); },
    });
    const next = applyRun(await loadRooms(request), out, task);
    await saveRooms(next);
    const manager = await loadManager(request);
    const privateMsgs = await loadPrivate(request);
    await saveMemory(rememberRun(mem, out, task, { managerNotes: manager.notes, privateMsgs }));
    await dbPut('progress', { stage: 'done', at: Date.now() });
    return json(200, out, [bumpRunsCookie(request), appendLog(request, entriesForRun(out, task)), roomsCookie(next)]);
  } catch (e) {
    return json(500, { error: e.message }, [bumpRunsCookie(request)]);
  }
};
