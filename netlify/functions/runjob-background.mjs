// The run itself, executed in a background function (15 minute limit) so a slow
// free model cannot time out the page's request. Started only by /api/run.
import { verifyJob } from '../../lib/job.js';
import { runTask } from '../../lib/company.js';
import { applyRun, loadRooms, saveRooms, loadManager, loadPrivate } from '../../lib/rooms.js';
import { loadMemory, rememberRun, saveMemory } from '../../lib/memory.js';
import { dbPut } from '../../lib/store.js';

export const handler = async (event) => {
  let job = null;
  try { job = verifyJob(JSON.parse(event.body || '{}').token); } catch {}
  if (!job) return { statusCode: 401, body: 'bad job' };

  const { t: task, j: jobId } = job;
  const setStage = (stage) => { dbPut('progress', { job: jobId, stage, at: Date.now() }).catch(() => {}); };
  try {
    const mem = await loadMemory();
    const out = await runTask(task, { memory: mem, onStage: setStage });
    const rooms = applyRun(await loadRooms(null), out, task);
    await saveRooms(rooms);
    const manager = await loadManager(null);
    const privateMsgs = await loadPrivate(null);
    await saveMemory(rememberRun(mem, out, task, { managerNotes: manager.notes, privateMsgs }));
    await dbPut('job:last', {
      job: jobId,
      status: 'done',
      at: Date.now(),
      result: String(out.result || ''),
      events: (out.events || []).slice(-60),
      coordinator: out.coordinator || '',
    });
    await dbPut('progress', { job: jobId, stage: 'done', at: Date.now() });
    return { statusCode: 200, body: 'ok' };
  } catch (e) {
    await dbPut('job:last', { job: jobId, status: 'error', at: Date.now(), error: String(e && e.message || e).slice(0, 300) });
    await dbPut('progress', { job: jobId, stage: 'done', at: Date.now() });
    return { statusCode: 200, body: 'failed' };
  }
};
