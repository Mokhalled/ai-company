// متاح ولا لأ: لو عضو مش متاح لحد ساعة معينة، الشغل بيروح لغيره على طول، والصفحة بتقول كده.
import { dbGet, dbPut } from './store.js';
import { ID } from './identity.js';

const K = (id) => 'avail:' + id;
const ORDER = ['instinct', 'mohamed', 'zylaro'];

export async function set(id, untilMs, note = '') {
  const who = ID[id] ? id : 'instinct';
  await dbPut(K(who), { until: Number(untilMs || 0), note: String(note || '').slice(0, 80), at: Date.now() });
}

export async function status(id) {
  const r = await dbGet(K(id));
  const until = Number((r && r.until) || 0);
  const busy = until > Date.now();
  return { id, available: !busy, until: busy ? until : 0, note: busy ? (r.note || '') : '' };
}

export const hhmm = (ms) => {
  const d = new Date(Number(ms || 0));
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

// اختار عضو متاح: لو المطلوب مش متاح، بننزل على اللي بعده
export async function pick(preferred) {
  const first = ID[preferred] ? preferred : 'instinct';
  const s = await status(first);
  if (s.available) return { id: first, note: '' };
  for (const alt of ORDER) {
    if (alt === first) continue;
    const a = await status(alt);
    if (a.available) {
      return { id: alt, note: `${ID[first].name} مش متاح لحد ${hhmm(s.until)}، راحت ل${ID[alt].name}` };
    }
  }
  return { id: 'instinct', note: 'كل الفريق مشغول، إنستنكت بيمسكها' };
}

export async function all() {
  const out = {};
  for (const id of Object.keys(ID)) out[id] = await status(id);
  return out;
}
