// إنستنكت: العضو الخامس. المهام اللي بتتحوّل له مبتتشغلش على الموديلات المجانية خالص،
// بتستنى في طابور لحد ما الشغّال الخارجي يسحبها ويرجّع النتيجة.
import { dbGet, dbPut, dbList } from './store.js';
import { ID } from './identity.js';
import { newJobId } from './job.js';
import { beat } from './pulse.js';

const DJOB = (j) => 'djob:' + j;
const MEMBERS = ['instinct', 'mohamed', 'zylaro', 'gemini'];
const memberOf = (id) => (MEMBERS.includes(String(id || '')) ? String(id) : 'instinct');
const P = ID.instinct;
const now = () => Date.now();

// مقارنة ثابتة الوقت عشان المفتاح ما يتسربش من فروق التوقيت
function same(a, b) {
  const x = String(a || ''), y = String(b || '');
  if (!x || !y || x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

export function keyOk(request, env) {
  const want = String((env && env.INSTINCT_KEY) || '');
  if (!want) return false;
  const h = request.headers || new Headers();
  const got = h.get('x-instinct-key') || String(h.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return same(got, want);
}

export async function assign(env, task, member = 'instinct') {
  const t = String(task || '').trim().slice(0, 1200);
  if (!t) throw new Error('اكتب المهمة أولا.');
  const who = memberOf(member);
  const job = newJobId();
  const at = now();
  await dbPut('run:' + job, { job, task: t, status: 'waiting', stage: who, at, owner: who });
  await dbPut(DJOB(job), { job, task: t, at, status: 'waiting', member: who });
  await dbPut('jidx:' + job, { job, task: t.slice(0, 120), status: 'waiting', stage: who, at, upd: at });
  await beat(who, 'مستني ينفذ: ' + t.slice(0, 80), 'waiting');
  await note('استلمت المهمة: ' + t.slice(0, 70) + ' — هشتغل عليها وأحط النتيجة هنا.', who);
  return job;
}

export async function waiting() {
  const rows = await dbList('djob:');
  return rows
    .map(r => r.data || {})
    .filter(r => r.job && r.status === 'waiting')
    .sort((a, b) => Number(a.at || 0) - Number(b.at || 0))
    .slice(0, 10)
    .map(r => ({ job: r.job, task: r.task, at: r.at, member: memberOf(r.member) }));
}

export async function finish(job, { text = '', file = null, image = null } = {}) {
  const id = String(job || '');
  const run = id ? await dbGet('run:' + id) : null;
  if (!run || !MEMBERS.includes(String(run.owner || ''))) throw new Error('مفيش مهمة بالرقم ده.');
  const who = memberOf(run.owner);
  const P2 = ID[who];
  const body = String(text || '').slice(0, 20000);
  if (!body && !file && !image) throw new Error('ابعت نص أو ملف أو صورة.');
  const at = now();

  await dbPut('step:' + id + ':work:' + who, { team: who, title: run.task.slice(0, 80), text: body, by: P2.name, provider: P2.name, at });
  if (image && image.b64) {
    const mime = String(image.mime || (String(image.b64).startsWith('/9j/') ? 'image/jpeg' : 'image/png'));
    await dbPut('img:' + id, { b64: String(image.b64).slice(0, 3_000_000), mime, model: P2.name, at });
    await dbPut('step:' + id + ':review:image', { team: who, by: P2.name, ok: true, model: P2.name, title: 'صورة للمهمة', at });
  }
  if (file && file.b64) {
    await dbPut('df:' + id, { name: String(file.name || 'ملف').slice(0, 80), mime: String(file.mime || 'application/octet-stream'), b64: String(file.b64).slice(0, 3_000_000), at });
  }
  await dbPut('run:' + id, { ...run, status: 'done', stage: 'done', result: body, doneAt: at });
  await dbPut(DJOB(id), { job: id, task: run.task, at: run.at, status: 'done', at2: at });
  await dbPut('jidx:' + id, { job: id, task: String(run.task).slice(0, 120), status: 'done', stage: 'done', at: Number(run.at || at), upd: at });
  await dbPut('lastjob:' + who, { job: id, at });
  await note('خلصت مهمة: ' + String(run.task).slice(0, 70) + ' — النتيجة في صفحة المهمة.', who);
  return { job: id, member: who };
}

async function note(t, who = 'instinct') {
  try {
    const me = ID[memberOf(who)];
    const m = (await dbGet('meeting')) || { topic: 'اجتماع مفتوح', msgs: [], at: '', decision: '' };
    const msgs = Array.isArray(m.msgs) ? m.msgs.slice(-24) : [];
    msgs.push({ w: me.name, num: me.num, pic: me.pic, t: String(t).slice(0, 300) });
    await dbPut('meeting', { ...m, msgs: msgs.slice(-26) });
  } catch (e) {
    console.log('instinct note failed', e.message);
  }
}

export async function fileFor(job) {
  const id = String(job || '');
  return id ? await dbGet('df:' + id) : null;
}
