// جولة قدرات قبل التقسيم: كل عضو يقول هو أقوى في إيه في المهمة دي بالذات،
// والتقسيم يمشي على كلامه، والصفحة توري: قال إيه، خد إيه، وليه.
import { dbGet, dbPut } from './store.js';
import { ID } from './identity.js';
import { ask, cleanResult, coordinator } from './company.js';

const KEY = 'round:last';
const MEMBERS = ['instinct', 'mohamed', 'zylaro'];
const norm = (s) => String(s || '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();

// كلمات كل عضو بيتفوّق فيها، من ملفه
const STRENGTH = {
  instinct: ['بناء', 'برمجه', 'كود', 'تحليل', 'خطه', 'بحث', 'كتابه', 'تلخيص', 'صوره', 'تصميم', 'فيديو', 'تقرير', 'موقع'],
  mohamed: ['تنفيذ', 'ملف', 'رفع', 'ميداني', 'تسليم', 'استلام', 'ورق'],
  zylaro: ['مراجعه', 'تدقيق', 'سريع', 'جوده', 'اخطاء', 'تنفيذ'],
};

const overlap = (task, words) => {
  const t = norm(task);
  const hits = words.filter(w => t.includes(norm(w)));
  return { hits, score: hits.length };
};

export async function run(task) {
  const t = String(task || '').trim().slice(0, 400);
  const rows = [];
  for (const id of MEMBERS) {
    const p = ID[id];
    const { hits, score } = overlap(t, STRENGTH[id] || []);
    let claim = '';
    if (id === 'instinct') {
      try {
        const r = await ask(coordinator(), [
          { role: 'system', content: 'أنت إنستنكت، المدير وبتبني وتنفذ في شركة صغيرة. بترد في سطر واحد مصري.' },
          { role: 'user', content: `المهمة: "${t}"\nإيه أقوى حاجة تقدر تعملها إنت في المهمة دي بالذات؟ سطر واحد، ابدأ بـ"أقوى حاجة عندي:".` },
        ]);
        claim = cleanResult(r.text).split('\n')[0].slice(0, 160);
      } catch (e) {}
    }
    if (!claim || claim === 'demo' || claim.length < 8) {
      if (hits.length) claim = `أقوى حاجة عندي في المهمة دي: ${hits.slice(0, 2).join(' و')}`;
      else claim = `مش الأقوى في المهمة دي، أقدر أنفذ أو أراجع لو احتاجني حد`;
    }
    rows.push({ id, name: p.name, num: p.num, claim, score, hits });
  }
  const owner = rows.slice().sort((a, b) => b.score - a.score)[0];
  const winner = rows.find(r => r.id === owner.id);
  const why = winner.hits.length
    ? `قال إنه أقوى في «${winner.hits[0]}»، والمهمة فيها الكلمة دي`
    : `مفيش كلمة واضحة لحد، فالمدير مسكها`;
  const rec = {
    task: t,
    rows: rows.map(r => ({ id: r.id, name: r.name, num: r.num, claim: r.claim, took: r.id === owner.id, why: r.id === owner.id ? why : 'مسك جزء تاني' })),
    owner: owner.id,
    why,
    at: Date.now(),
  };
  await dbPut(KEY, rec);
  return rec;
}

export const last = async () => (await dbGet(KEY)) || null;
