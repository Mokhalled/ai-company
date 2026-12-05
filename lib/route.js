// توزيع المهمة على العضو اللي ينفع: كلمات مفتاحية بسيطة، من غير أي موديل ومن غير أي تكلفة.
import { ID } from './identity.js';

const norm = (s) => String(s || '')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .toLowerCase();

// الأداة اللي إنستنكت هيستخدمها، والعضو اللي المهمة بتروح له.
const RULES = [
  { tool: 'مراجعة', words: ['راجع', 'مراجعه', 'تدقيق', 'دقق', 'اخطاء', 'تحقق', 'جوده', 'صحح', 'قائمه تحقق'] },
  { tool: 'بحث ويب', words: ['بحث', 'ابحث', 'دور علي', 'اسعار', 'سعر', 'منافس', 'مقارنه', 'قارن', 'احصاء', 'مصادر', 'ارقام', 'سوق', 'دراسه'] },
  { tool: 'موديل مجاني', words: ['اكتب', 'كتابه', 'مقال', 'بوست', 'اعلان', 'رساله', 'عنوان', 'محتوي', 'كابشن', 'سكريبت', 'نص', 'كود', 'برمجه', 'خطه', 'تحليل'] },
  { tool: 'فيديو', words: ['فيديو', 'ريلز', 'موشن', 'مونتاج'] },
  { tool: 'صور', words: ['صوره', 'تصميم', 'بوستر', 'لوجو', 'غلاف'] },
  { tool: 'ملفات', words: ['ملف', 'تقرير', 'عرض', 'pdf', 'مستند', 'مرفق'] },
];
const MANUAL = ['ميداني', 'ورقي', 'اطلع', 'روح', 'سلم', 'استلم', 'رفع ملف'];

// الأعضاء اللي بيشتغلوا على موديلات مجانية (شغل فوري). الباقي شغلهم في الطابور.
export const MODEL_MEMBERS = []; // مفيش أعضاء موديلات: الموديل أداة، مش عضو
export const isModelMember = () => false;

export function routeTask(text) {
  const t = norm(text);
  let best = null;
  for (const r of RULES) {
    let hits = 0;
    let word = '';
    for (const w of r.words) if (t.includes(norm(w))) { hits += 1; if (!word) word = w; }
    if (hits && (!best || hits > best.hits)) best = { tool: r.tool, hits, word };
  }
  const manual = MANUAL.some(w => t.includes(norm(w)));
  const id = manual ? 'mohamed' : 'instinct';
  const p = ID[id] || ID.instinct;
  const tool = best ? best.tool : '';
  const why = best ? `فيها «${best.word}»` + (manual ? ' وشغل بإيد' : `، وإنستنكت هيستخدم أداة ${best.tool}`) : 'مفيش كلمة واضحة، إنستنكت بيمسكها';
  return { id, name: p.name, role: p.role, why, tool, model: false };
}
