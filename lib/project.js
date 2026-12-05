// كل مشروع ليه صفحته وشات الفريق بتاعه، ورأي موديل خارجي في الخطة، واسم يقدر المدير يغيّره.
import { dbGet, dbPut, dbList } from './store.js';
import { ID } from './identity.js';
import { ask, cleanResult, coordinator, gptSeat } from './company.js';
import { newJobId } from './job.js';

const P = (id) => 'proj:' + id;
const IDX = 'proj:index';

export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// اسم المشروع: عضو بيقترح عنوان قصير، ولو الموديل مش متاح بنرجع لنص المهمة
async function proposeName(task) {
  try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: 'أنت بتقترح اسم مشروع قصير بالعربي المصري، من ٢ لـ٤ كلمات، من غير علامات ترقيم ومن غير كلمة «مشروع» في الأول. اكتب الاسم بس.' },
      { role: 'user', content: `المهمة: "${String(task || '').slice(0, 300)}"\nاقترح اسم المشروع.` },
    ]);
    const t = cleanResult(r.text).split('\n')[0].replace(/[«»"'.:؛]/g, '').trim();
    if (t && t.length >= 3) return t.slice(0, 40);
  } catch (e) {}
  return String(task || '').slice(0, 40);
}

export async function create({ task, owner, claims = [], kind = 'text', brief = '' }) {
  const id = newId();
  const name = await proposeName(task);
  const msgs = [{ who: 'محمد', num: '01', me: true, text: String(task || ''), at: Date.now(), kind: 'task' }];
  for (const c of claims) msgs.push({ who: c.name, num: c.num, text: c.claim, at: Date.now(), kind: 'claim' });
  const rec = { id, name, task: String(task || ''), owner: owner || 'instinct', status: 'running', msgs, plan: null, kind, brief: String(brief || ''), at: Date.now(), upd: Date.now() };
  await dbPut(P(id), rec);
  const idx = (await dbGet(IDX)) || { ids: [] };
  await dbPut(IDX, { ids: [id, ...(idx.ids || [])].slice(0, 30), at: Date.now() });
  return rec;
}

// رأي موديل خارجي في خطة المشروع — بنقول اسم الموديل الحقيقي
export async function plan(id) {
  const p = await dbGet(P(id));
  if (!p) throw new Error('مفيش مشروع بالرقم ده.');
  const seat = gptSeat();
  let text = '';
  let model = '';
  try {
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: 'أنت مستشار خارجي. بتقترح خطة عملية قصيرة بالعربي المصري في ٥ نقط مرقمة، كل نقطة سطر.' },
      { role: 'user', content: `المشروع: "${p.task}"\nاقترح خطة تنفيذ عملية.` },
    ]);
    text = cleanResult(r.text).slice(0, 900);
    model = (seat && seat.id === 'gpt') ? 'openai/gpt-oss-120b:free على OpenRouter' : ((r.by && r.by.name) || 'موديل مجاني');
  } catch (e) {
    text = 'الموديل الخارجي مش متاح دلوقتي، الخطة تتكتب من الفريق.';
    model = 'مش متاح';
  }
  p.plan = { text, model, at: Date.now() };
  p.upd = Date.now();
  await dbPut(P(id), p);
  return p.plan;
}

export async function get(id) {
  return dbGet(P(String(id || '')));
}

export async function list() {
  const idx = (await dbGet(IDX)) || { ids: [] };
  const out = [];
  for (const id of idx.ids || []) {
    const p = await dbGet(P(id));
    if (p) out.push(p);
  }
  return out;
}

export async function rename(id, name) {
  const p = await dbGet(P(String(id || '')));
  if (!p) throw new Error('مفيش مشروع بالرقم ده.');
  p.name = String(name || '').slice(0, 60) || p.name;
  p.upd = Date.now();
  p.msgs.push({ who: ID.me.name, num: '01', me: true, text: 'سمّيت المشروع: ' + p.name, at: Date.now(), kind: 'rename' });
  await dbPut(P(id), p);
  return p;
}

export async function say(id, text) {
  const p = await dbGet(P(String(id || '')));
  if (!p) throw new Error('مفيش مشروع بالرقم ده.');
  const t = String(text || '').trim().slice(0, 500);
  if (!t) throw new Error('اكتب حاجة الأول.');
  p.msgs.push({ who: ID.me.name, num: '01', me: true, text: t, at: Date.now(), kind: 'msg' });
  // رد الفريق: إنستنكت بيرد بالموديل كأداة، والباقي بملفه
  try {
    const r = await ask(coordinator(), [
      { role: 'system', content: 'أنت إنستنكت، المدير وبتبني وتنفذ. بترد في سطرين مصري على طلب المدير محمد في مشروع شغال.' },
      { role: 'user', content: `المشروع: "${p.task}"\nكلام محمد دلوقتي: "${t}"\nرد بإيه اللي هتعمله.` },
    ]);
    p.msgs.push({ who: 'إنستنكت', num: '00', text: cleanResult(r.text).slice(0, 400), at: Date.now(), kind: 'reply' });
  } catch (e) {}
  p.status = 'running';
  p.upd = Date.now();
  await dbPut(P(id), p);
  return p;
}

// الحالة: مين خلّص وإيه اللي شغال
export async function statusOf(p) {
  const runs = (await dbList('jidx:')).map(r => r.data || {});
  const mine = runs.filter(r => r.job && String(r.task || '').slice(0, 40) === String(p.task || '').slice(0, 40));
  const done = mine.filter(r => r.status === 'done').length;
  const running = mine.filter(r => r.status === 'running').length;
  const waiting = mine.filter(r => r.status === 'waiting').length;
  return { done, running, waiting, total: mine.length };
}

// إضافة رأي خارجي (بيجي من طابور الآراء) على المشروع
export async function addOpinion(id, op) {
  const p = await dbGet(P(String(id || '')));
  if (!p) throw new Error('مفيش مشروع بالرقم ده.');
  p.opinions = [...(p.opinions || []), { label: op.label || 'رأي خارجي', text: op.text || '', at: op.at || Date.now(), question: op.question || '' }].slice(-10);
  p.upd = Date.now();
  await dbPut(P(p.id), p);
  return p;
}

// عضو بيحط رسالة في شات المشروع (مع ملف لو عنده)
export async function post(id, msg) {
  const p = await dbGet(P(String(id || '')));
  if (!p) return null;
  const msgs = p.msgs || [];
  const nextId = msgs.length ? Number(msgs[msgs.length - 1].id || msgs.length - 1) + 1 : 0;
  p.msgs = [...msgs, { at: Date.now(), id: nextId, ...msg }].slice(-200);
  p.upd = Date.now();
  await dbPut(P(p.id), p);
  return p;
}
