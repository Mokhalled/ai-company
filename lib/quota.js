// حصة يومية لكل قدرة: فيديو، صور، بحث، موديل. اللي يخلص حصته، الشغل بيروح لغيره،
// ولو مفيش حد عنده حصة، المهمة تفضل مستنية مع صاحبها وتوضح وقت التجديد.
import { dbGet, dbPut } from './store.js';
import { ID } from './identity.js';

export const CAPS = { video: 2, image: 6, search: 40, model: 200 };
export const AR = { video: 'فيديو', image: 'صور', search: 'بحث', model: 'موديل' };
const ORDER = ['instinct', 'mohamed', 'zylaro'];

const day = () => new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10); // بتوقيت القاهرة تقريبًا
const K = (id, cap) => `quota:${id}:${cap}:${day()}`;

export const capFor = (text) => {
  const t = String(text || '');
  if (/(فيديو|ريلز|موشن|مونتاج)/.test(t)) return 'video';
  if (/(صورة|صور|تصميم|بوستر|غلاف|لوجو)/.test(t)) return 'image';
  if (/(بحث|ابحث|أسعار|اسعار|منافس|مقارنة|مصادر)/.test(t)) return 'search';
  return 'model';
};

export async function used(id, cap) {
  const r = await dbGet(K(id, cap));
  return Number((r && r.n) || 0);
}

export async function take(id, cap) {
  const n = await used(id, cap);
  if (n >= (CAPS[cap] || 0)) return false;
  await dbPut(K(id, cap), { n: n + 1, at: Date.now() });
  return true;
}

// التجديد الساعة ١٢ بالليل بتوقيت القاهرة (UTC+2)
export const resetAt = () => {
  const now = Date.now();
  const cairo = new Date(now + 2 * 3600 * 1000);
  const midnightCairo = Date.UTC(cairo.getUTCFullYear(), cairo.getUTCMonth(), cairo.getUTCDate() + 1, 0, 0, 0) - 2 * 3600 * 1000;
  return midnightCairo;
};

// ياخد الشغل لو عنده حصة، وإلا يدوّر على حد تاني، وإلا يرجّع مستنية
export async function claim(preferred, cap) {
  const first = ID[preferred] ? preferred : 'instinct';
  // إنستنكت بيدير ويوزّع، ومش مربوط بحصة يومية
  if (first === 'instinct') return { id: 'instinct', note: '' };
  if (await take(first, cap)) return { id: first, note: '' };
  for (const alt of ORDER) {
    if (alt === first) continue;
    if (await take(alt, cap)) {
      return { id: alt, note: `${ID[first].name} خلّص حصة ${AR[cap]} النهارده (${CAPS[cap]}/${CAPS[cap]})، راحت ل${ID[alt].name}` };
    }
  }
  return { id: first, note: `كل الفريق خلّص حصة ${AR[cap]} النهارده، المهمة مستنية لحد ${new Date(resetAt()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}` , waiting: true };
}

export async function summary() {
  const out = {};
  for (const id of ORDER) {
    out[id] = {};
    for (const cap of Object.keys(CAPS)) out[id][cap] = { used: await used(id, cap), cap: CAPS[cap] };
  }
  return out;
}
