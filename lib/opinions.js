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
  return true;
}
