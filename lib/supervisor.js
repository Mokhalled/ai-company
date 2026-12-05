// المشرف: كل دقيقة بيبص على الشغل، يلاقي اللي واقف، يسأل ليه، يدّي الخطوة الجاية،
// ولو ما اتحركش بيدّي الشغل لغيره. وكل حاجة بتتكتب في سجل تقدر تشوفه.
import { dbGet, dbPut, dbList } from './store.js';
import { autoRequest } from './opinions.js';
import { ID } from './identity.js';
import { ask, cleanResult, coordinator } from './company.js';
import { beat } from './pulse.js';
import { hhmm } from './avail.js';
import { pump } from './pump.js';

const LOG = 'suplog:';
const NOTE = (j) => 'sup:' + j;
const MAX_LOG = 40;
const STALL_MS = 120000;      // دقيقتين من غير حركة = واقف
const HANDOFF_AFTER = 2;      // مرتين ملاحظات وبعدها بنحوّل الشغل

const now = () => Date.now();
const mins = (ms) => Math.max(1, Math.round(Number(ms || 0) / 60000));

export async function log(entries) {
  const rows = await dbList(LOG);
  const all = rows.map(r => r.data).filter(Boolean);
  const list = [...entries, ...all].sort((a, b) => Number(b.at) - Number(a.at)).slice(0, MAX_LOG);
  await dbPut('suplog:index', { list, at: now() });
  return list;
}

export async function readLog() {
  const r = await dbGet('suplog:index');
  return (r && Array.isArray(r.list)) ? r.list : [];
}

// حالة كل عضو دلوقتي، من الشغل اللي في الطابور والجاري
export async function state() {
  const runs = (await dbList('jidx:')).map(r => r.data || {}).filter(r => r.job);
  const jobs = (await dbList('djob:')).map(r => r.data || {}).filter(r => r.job);
  const out = {};
  for (const id of ['instinct', 'mohamed', 'zylaro']) out[id] = { id, name: ID[id].name, active: 0, waiting: 0, stalled: 0, items: [] };
  const push = (row) => {
    const who = String(row.member || row.owner || row.stage || 'instinct');
    const id = out[who] ? who : 'instinct';
    const age = now() - Number(row.upd || row.at || 0);
    const waiting = row.status === 'waiting' && age <= 600000;
    const stalled = row.status !== 'done' && row.status !== 'error' && age > STALL_MS;
    out[id].items.push({ job: row.job, task: String(row.task || '').slice(0, 70), status: row.status, age, stalled, waiting });
    if (waiting) out[id].waiting += 1; else if (stalled) out[id].stalled += 1; else out[id].active += 1;
  };
  runs.forEach(push);
  jobs.filter(j => j.status === 'waiting').forEach(push);
  return out;
}

// نبضة واحدة: بنلاقي الواقف، بنسأله ليه (بمكالمة حقيقية للموديل)، وبنقرر
export async function tick(env) {
  const entries = [];
  try {
    const hb = (await dbGet('sup:tick')) || { n: 0 };
    await dbPut('sup:tick', { n: Number(hb.n || 0) + 1, at: now(), lastEntries: entries.length });
  } catch (e) {}
  // الأول: بنشغّل أي بند قاعد «مستني» ومفيش وراه منفّذ، بنفس منفّذ البنود
  try {
    const pumped = await pump(env, { max: 2 });
    for (const x of pumped) entries.push({ at: now(), action: x.action || 'pump', job: x.job, member: x.member, line: x.line });
  } catch (e) { console.log('pump failed', e && e.message); }

  const runs = (await dbList('jidx:')).map(r => r.data || {}).filter(r => r.job);
  const jobs = (await dbList('djob:')).map(r => r.data || {}).filter(r => r.job);
  const seen = new Set();
  const candidates = [];

  for (const r of runs) {
    const st = String(r.status || '');
    if (st === 'done' || st === 'error') continue;
    const age = now() - Number(r.upd || r.at || 0);
    if (age > STALL_MS) candidates.push({ kind: 'run', job: r.job, task: r.task, member: r.owner || 'instinct', age, stage: r.stage });
  }
  for (const j of jobs) {
    if (String(j.status) !== 'waiting') continue;
    const age = now() - Number(j.at || 0);
    if (age > STALL_MS) candidates.push({ kind: 'queue', job: j.job, task: j.task, member: j.member || 'instinct', age, stage: 'waiting' });
  }

  for (const c of candidates.slice(0, 3)) {
    if (seen.has(c.job)) continue;
    seen.add(c.job);
    const prev = (await dbGet(NOTE(c.job))) || { n: 0 };
    const n = Number(prev.n || 0) + 1;
    // سؤال حقيقي: ليه واقف وإيه الخطوة الجاية
    let why = '';
    let next = '';
    try {
      const r = await ask(coordinator(), [
        { role: 'system', content: 'أنت مشرف على فريق شغل. بترد في سطرين مصري: السبب المحتمل للوقفة، وبعدها "الخطوة:" وجملة واحدة عملية.' },
        { role: 'user', content: `المهمة: "${c.task}"\nمرحلتها: ${c.stage}\nواقفة من ${mins(c.age)} دقيقة عند ${ID[c.member] ? ID[c.member].name : 'عضو'}.\nليه واقفة وإيه الخطوة الجاية؟` },
      ]);
      const txt = cleanResult(r.text);
      why = txt.split('\n')[0].slice(0, 160);
      next = (txt.match(/الخطوة:([\s\S]+)/) || [])[1] || txt.split('\n')[1] || 'نكمل من نفس المرحلة';
      next = String(next).slice(0, 160);
    } catch (e) {
      why = 'مفيش رد من الموديل، الوقفة غالبًا انتظار.';
      next = 'نعيد المحاولة ولو فشلت تاني بنحوّلها لعضو تاني.';
    }

    const entry = { job: c.job, task: String(c.task || '').slice(0, 70), member: c.member, why, next, n, at: now(), action: 'note' };

    // لو ما اتحركش بعد مرتين: نحوّل الشغل لعضو تاني
    if (n >= HANDOFF_AFTER) {
      const others = ['instinct', 'mohamed', 'zylaro'].filter(x => x !== c.member);
      const to = others[(n - HANDOFF_AFTER) % others.length] || 'instinct';
      if (c.kind === 'queue') {
        const row = await dbGet('djob:' + c.job);
        if (row) await dbPut('djob:' + c.job, { ...row, member: to });
        const run = await dbGet('run:' + c.job);
        if (run) await dbPut('run:' + c.job, { ...run, owner: to, stage: to });
        await beat(to, 'استلم مهمة كانت واقفة: ' + String(c.task || '').slice(0, 60), 'work');
      } else {
        const run = await dbGet('run:' + c.job);
        if (run) await dbPut('run:' + c.job, { ...run, owner: to });
        const idx = await dbGet('jidx:' + c.job);
        if (idx) await dbPut('jidx:' + c.job, { ...idx, stage: to, upd: now() });
      }
      entry.action = 'handoff';
      entry.to = to;
      // البند الواقف بيتسجل بسببه وبمين شايله
      try {
        const idx = await dbGet('jidx:' + c.job);
        if (idx) await dbPut('jidx:' + c.job, { ...idx, stuck: why, stuckNext: next, stuckAt: now(), stage: to, upd: now() });
        const dj = await dbGet('djob:' + c.job);
        if (dj) await dbPut('djob:' + c.job, { ...dj, stuck: why, stuckNext: next, stuckAt: now(), member: to });
      } catch (e) {}
      // لسه واقف بعد التحويل؟ بنسأل حد برة، وبنسجّل الطلب في طابور الآراء بالسياق الحقيقي
      try {
        const jp = await dbGet('jobproj:' + c.job);
        if (jp && jp.projectId) {
          const proj = await dbGet('proj:' + jp.projectId);
          const op = await autoRequest({
            projectId: jp.projectId,
            projectName: proj ? proj.name : '',
            question: `الشغل واقف على: "${String(c.task || '').slice(0, 120)}". ${ID[c.member] ? ID[c.member].name : 'عضو'} واقف من ${mins(c.age)} دقيقة، والتحويل لـ${ID[to] ? ID[to].name : to} ما حرّكش الشغل. السبب المحتمل: ${why} الخطوة اللي كانت مقترحة: ${next} إيه الحل العملي؟`,
            context: { job: c.job, member: c.member, to, why, next, age: c.age },
          });
          if (op) { entry.outside = op.id; entry.line = String(entry.line || '') + ' · طلب رأي خارجي ' + op.id; }
        }
      } catch (e) {}
      entry.line = `${ID[c.member].name} واقف من ${mins(c.age)} دقيقة، راحت ل${ID[to].name}`;
    } else {
      entry.line = `${ID[c.member].name} واقف من ${mins(c.age)} دقيقة — ${why}`;
    }
    await dbPut(NOTE(c.job), { n, at: now() });
    entries.push(entry);
  }

  // مفيش عضو يقف مكانه: اللي فاضي بناخد له جزء من اللي عنده شغل كتير
  const st = await state();
  // الواقف مش حالة راحة: في نفس النبضة بناخد له بند تاني من اللي عنده شغل كتير
  // الفاضي = اللي مش بيعمل حاجة فعلًا، حتى لو شايل بنود قابعة «مستني»
  const idle = Object.keys(st).filter(id => !st[id].active && !st[id].stalled)
    .concat(Object.keys(st).filter(id => st[id].stalled && !st[id].active));
  // اللي عنده بنود مستنية كتير هو اللي بيتحوّل منه، مش اللي شغال
  const donors = Object.keys(st).filter(id => (st[id].waiting || 0) >= 2);
  if (idle.length && donors.length) {
    const to = idle[0];
    const from = donors[0];
    const item = (st[from].items || []).find(i => i.waiting) || (st[from].items || [])[0];
    if (item && item.job) {
      const djob = await dbGet('djob:' + item.job);
      if (djob) await dbPut('djob:' + item.job, { ...djob, member: to });
      const run = await dbGet('run:' + item.job);
      if (run) await dbPut('run:' + item.job, { ...run, owner: to, stage: to });
      const idx = await dbGet('jidx:' + item.job);
      if (idx) await dbPut('jidx:' + item.job, { ...idx, stage: to, upd: now() });
      await beat(to, 'خد جزء من شغل ' + ID[from].name + ': ' + String(item.task || '').slice(0, 50), 'work');
      entries.push({
        at: now(), action: 'rebalance', job: item.job, member: to, from,
        line: `${ID[to].name} مكنش شغال، وخد له جزء من ${ID[from].name} في نفس اللحظة: ${String(item.task || '').slice(0, 50)}`,
        next: 'يكمله ويسلمه، ولو وقف المشرف هيتابع تاني',
      });
    }
  }

  // اللي مش شغال خالص: نبض "مستني شغل" عشان الصفحة تبقى صادقة
  for (const id of Object.keys(st)) {
    const s = st[id];
    if (!s.active && !s.waiting && !s.stalled) await beat(id, 'مستني شغل', 'idle');
  }
  if (!entries.length) entries.push({ at: now(), action: 'quiet', line: 'كل حاجة ماشية، مفيش حاجة واقفة', job: '' });
  await log(entries);
  return { checked: candidates.length, acted: entries.filter(e => e.action !== 'quiet').length, entries };
}
