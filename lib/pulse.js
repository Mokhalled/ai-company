// نبض كل عضو: آخر حاجة بيعملها دلوقتي، عشان الصفحة تقول هو شغال في إيه في اللحظة دي.
import { dbGet, dbPut, dbList } from './store.js';
import { ID, people } from './identity.js';

const K = (id) => 'pulse:' + id;

export async function beat(id, text, kind = 'work') {
  const who = ID[id] ? id : 'instinct';
  await dbPut(K(who), { text: String(text || '').slice(0, 160), kind, at: Date.now() });
}

export async function beats() {
  const rows = await dbList('pulse:');
  const map = {};
  for (const r of rows) map[r.id.slice(6)] = r.data;
  return people().map(p => ({ id: p.id, name: p.name, num: p.num, role: p.role, pic: p.pic, photo: p.photo, badge: p.badge, ...(map[p.id] || {}) }));
}

export const ago = (at) => {
  const s = Math.max(0, Math.round((Date.now() - Number(at || 0)) / 1000));
  if (!at) return '';
  if (s < 60) return 'دلوقتي';
  if (s < 3600) return `من ${Math.round(s / 60)} دقيقة`;
  if (s < 86400) return `من ${Math.round(s / 3600)} ساعة`;
  return `من ${Math.round(s / 86400)} يوم`;
};
