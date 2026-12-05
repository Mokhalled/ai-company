// حدود المزودين المجانيين: عدّاد طلبات محفوظ في نفس قاعدة البيانات (مشترك بين كل النسخ)،
// وتهدئة قصيرة بعد 429 أو timeout، عشان المهمة ما تفضلش تخبط على مزود رفض.
import { dbGet, dbPut } from './store.js';

const day = () => new Date().toISOString().slice(0, 10);
const month = () => day().slice(0, 7);
const COOLDOWN_MS = 5 * 60 * 1000;

// الحدود المعروفة للمزودين المجانيين (اسم المزود = id في lib/providers.js).
export const CAPS = {
  openrouter: { n: 50, per: 'day' },
  requesty: { n: 200, per: 'day' },
  cohere: { n: 1000, per: 'month' },
};

const key = (id) => (CAPS[id] && CAPS[id].per === 'month' ? 'pcount:' + month() + ':' + id : 'pcount:' + day() + ':' + id);

export async function spent(id) {
  const r = await dbGet(key(id));
  return Number((r && r.n) || 0);
}

export async function bump(id) {
  const k = key(id);
  const r = await dbGet(k);
  await dbPut(k, { n: Number((r && r.n) || 0) + 1, at: Date.now() });
}

// '' = المزود متاح، 'cap' = خلص عدده، 'cool' = في تهدئة بعد رفض
export async function skip(id) {
  const cap = CAPS[id];
  if (cap && (await spent(id)) >= cap.n) return 'cap';
  const c = await dbGet('pcool:' + id);
  if (c && Number(c.until) > Date.now()) return 'cool';
  return '';
}

export async function cool(id, ms = COOLDOWN_MS) {
  await dbPut('pcool:' + id, { until: Date.now() + ms, at: Date.now() });
}
