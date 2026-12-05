// مضخة الطابور: البنود اللي كانت مستنية على شغّال خارجي مفيش، بتتنفذ هنا بنفس منفّذ البنود،
// وبتطلع ملف زي أي بند تاني، وبتتسجّل في مشروع واحد ظاهر بدل ما تقعد «مستني» للأبد.
import { dbGet, dbPut, dbList } from './store.js';
import * as project from './project.js';
import * as work from './work.js';
import * as instinct from './instinct.js';
import { ID } from './identity.js';

const CATCH = 'pump:project';
const MAX_TRIES = 3;

async function catchProject() {
  const row = await dbGet(CATCH);
  if (row && row.id) {
    const p = await project.get(row.id);
    if (p) return p;
  }
  const p = await project.create({ task: 'شغل كان مستني في الطابور من غير شغّال ينفذه', owner: 'instinct' });
  await dbPut(CATCH, { id: p.id, at: Date.now() });
  return p;
}

export async function pump(env, { max = 2 } = {}) {
  const rows = (await dbList('djob:'))
    .map(r => r.data || {})
    .filter(r => r.job && r.status === 'waiting')
    .sort((a, b) => Number(a.at || 0) - Number(b.at || 0))
    .slice(0, max);
  if (!rows.length) return [];
  let proj = null;
  const out = [];
  for (const row of rows) {
    const job = String(row.job);
    const tries = Number(row.tries || 0);
    if (tries >= MAX_TRIES) {
      await dbPut('djob:' + job, { ...row, status: 'error', why: 'فشل ' + tries + ' مرات، وقف' });
      out.push({ job, line: 'بند مستني فشل ' + tries + ' مرات فوقف: ' + String(row.task || '').slice(0, 50) });
      continue;
    }
    try { proj = proj || await catchProject(); } catch (e) { return out; }
    // قفل البند الأول عشان ما يتنفذش مرتين في نفس الوقت
    await dbPut('djob:' + job, { ...row, status: 'running', pickedAt: Date.now() });
    try {
      const who = ['instinct', 'mohamed', 'zylaro'].includes(String(row.member)) ? String(row.member) : 'instinct';
      const nm = (ID[who] || ID.instinct).name;
      const task = String(row.task || '').slice(0, 300);
      const item = { n: 1, by: who, title: task.slice(0, 80), first: '' };
      const res = await work.piece(env, { projectId: proj.id, job, task, item });
      // البند بقى له ملف؛ بنقفل المهمة، ولو صف المهمة نفسه ناقص بنقفله هنا برضه
      try {
        await instinct.finish(job, { text: res.text || '' });
      } catch (e) {
        const cur = (await dbGet('djob:' + job)) || row;
        await dbPut('djob:' + job, { ...cur, status: 'done', at2: Date.now() });
        const idx = (await dbGet('jidx:' + job)) || {};
        await dbPut('jidx:' + job, { ...idx, job, task: task.slice(0, 120), status: 'done', stage: 'done', upd: Date.now() });
        const run = await dbGet('run:' + job);
        if (run) await dbPut('run:' + job, { ...run, status: 'done', stage: 'done', doneAt: Date.now() });
      }
      await dbPut('jobproj:' + job, { job, projectId: proj.id, at: Date.now() });
      out.push({ job, member: who, artId: res.artId, action: 'pump', line: `${nm} نفّذ بند كان مستني من غير منفّذ: ${task.slice(0, 60)}` });
    } catch (e) {
      const cur = (await dbGet('djob:' + job)) || row;
      await dbPut('djob:' + job, { ...cur, status: 'waiting', tries: tries + 1, why: String((e && e.message) || e).slice(0, 120) });
      out.push({ job, action: 'pump', line: 'فشل تنفيذ بند مستني (محاولة ' + (tries + 1) + '): ' + String((e && e.message) || e).slice(0, 60) });
    }
  }
  return out;
}
