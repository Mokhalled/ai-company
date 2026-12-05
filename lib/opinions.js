// طابور الآراء الخارجية: الموقع بيسجل طلب، ومشغّل المتصفح بيجيب الإجابة من ChatGPT ويلزقها،
// والإجابة بتظهر على صفحة المشروع بلافتة صريحة وتاريخ.
import { dbGet, dbPut } from './store.js';
import { addOpinion } from './project.js';

const K = (id) => 'op:' + id;
const IDX = 'op:index';
const newId = () => 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export async function request({ projectId = '', projectName = '', question = '' }) {
  const id = newId();
  const row = {
    id,
    projectId: String(projectId || ''),
    projectName: String(projectName || ''),
    question: String(question || '').slice(0, 600),
    at: Date.now(),
    status: 'pending',
  };
  await dbPut(K(id), row);
  const idx = (await dbGet(IDX)) || { ids: [] };
  await dbPut(IDX, { ids: [id, ...(idx.ids || [])].slice(0, 100), at: Date.now() });
  return row;
}

// طلب تلقائي من المشرف: واحد لكل مشروع في الساعة، عشان المهمة الواقفة ما تغرّقش الطابور
export async function autoRequest({ projectId = '', projectName = '', question = '', context = null }) {
  if (!projectId) return null;
  const cap = await dbGet('opcap:' + projectId);
  if (cap && Date.now() - Number(cap.at || 0) < 60 * 60 * 1000) return null;
  const row = await request({ projectId, projectName, question });
  await dbPut('opcap:' + projectId, { at: Date.now(), id: row.id, auto: true, context });
  return row;
}

export async function list() {
  const idx = (await dbGet(IDX)) || { ids: [] };
  const out = [];
  for (const id of idx.ids || []) {
    const r = await dbGet(K(id));
    if (r) out.push(r);
  }
  return out;
}

export async function answer(id, text) {
  const r = await dbGet(K(String(id || '')));
  if (!r) throw new Error('مفيش طلب بالرقم ده.');
  const t = String(text || '').trim();
  if (!t) throw new Error('الصق الإجابة الأول.');
  const at = Date.now();
  await dbPut(K(r.id), { ...r, status: 'answered', answer: t.slice(0, 6000), answeredAt: at });
  if (r.projectId) {
    await addOpinion(r.projectId, { label: 'رأي ChatGPT (حساب مجاني)', text: t.slice(0, 6000), at, question: r.question });
  }
  // وبيظهر كمان في شات الاجتماع/المشروع عشان الفريق يشوف الاقتراح مكان الشغل
  try {
    const { appendTurn } = await import('./meet.js');
    await appendTurn({ w: 'رأي ChatGPT (حساب مجاني)', num: '', t: t.slice(0, 1500) });
  } catch (e) {}
  return true;
}
