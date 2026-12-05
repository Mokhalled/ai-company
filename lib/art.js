// صور حقيقية من Workers AI (حصة مجانية يومية، من غير أي مفتاح دفع).
// كل صورة بتتحفظ في نفس المخزن اللي بنستخدمه، وبتتقدّم من صفحة اللي عملها.
import { dbGet, dbPut } from './store.js';

// الموديلات مرتبة من الأرخص للأغلى في الاستهلاك، وبننزل للموديل اللي بعده لو الأول رفض.
const MODELS = [
  '@cf/black-forest-labs/flux-2-klein-4b',
  '@cf/black-forest-labs/flux-2-klein-9b',
  '@cf/leonardo/phoenix-1.0',
  '@cf/leonardo/lucid-origin',
];
export const IMG_CAP = 6;
const day = () => new Date().toISOString().slice(0, 10);

export async function imagesToday() {
  const r = await dbGet('imgs:' + day());
  return Number((r && r.n) || 0);
}

async function bump() {
  const n = (await imagesToday()) + 1;
  await dbPut('imgs:' + day(), { n, at: Date.now() });
  return n;
}

export async function generateImage(env, { job, prompt }) {
  const ai = env && env.AI;
  if (!ai || typeof ai.run !== 'function') return { ok: false, why: 'خدمة الصور مش متاحة على الاستضافة دي.' };
  if ((await imagesToday()) >= IMG_CAP) return { ok: false, why: 'خلص عدد الصور المجاني النهاردة. بكرة يرجع.' };
  const p = String(prompt || '').slice(0, 400);
  if (!p) return { ok: false, why: 'مفيش وصف للصورة.' };
  let last = '';
  for (const model of MODELS) {
    try {
      const res = await ai.run(model, { prompt: p });
      const b64 = res && (res.image || (res.result && res.result.image) || (Array.isArray(res) ? res[0] : ''));
      if (!b64 || typeof b64 !== 'string') { last = model + ': مفيش صورة راجعة'; continue; }
      const n = await bump();
      const mime = b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('iVBOR') ? 'image/png' : 'image/png';
      await dbPut('img:' + job, { b64, mime, prompt: p, model, at: Date.now() });
      return { ok: true, model, left: Math.max(0, IMG_CAP - n) };
    } catch (e) {
      last = model + ': ' + String((e && e.message) || e).slice(0, 140);
    }
  }
  return { ok: false, why: last || 'مفيش موديل صور شغال.' };
}

export async function loadImage(job) {
  return (await dbGet('img:' + job)) || null;
}
