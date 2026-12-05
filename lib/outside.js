// رأي خارجي: بنسأل موديل GPT مجاني (gpt-oss على OpenRouter) ونتناقش معاه كذا دور،
// وكل دور بيتسجل باسم صاحبه عشان يظهر على الموقع زي ما حصل بالظبط.
import { dbGet, dbPut } from './store.js';
import { ask, cleanResult, coordinator, gptSeat } from './company.js';
import { research } from './search.js';

const KEY = 'outside:last';
const MODEL_LABEL = 'موديل GPT مجاني (gpt-oss على OpenRouter)';
const load = async () => (await dbGet(KEY)) || { topic: '', turns: [], at: '' };

export async function thread() {
  return load();
}

export async function exchange(topic, managerView = '') {
  const t = String(topic || '').trim().slice(0, 300);
  if (!t) throw new Error('اكتب الموضوع أولا.');
  const out = gptSeat();
  const who = out ? out.name : coordinator().name;
  const turns = [];
  const push = (side, name, text) => turns.push({ side, name, text: String(text || '').slice(0, 1200), at: Date.now() });

  // بحث حقيقي عشان الرأي الخارجي يستند لحاجة، مش كلام من دماغه.
  let pack = '';
  let sources = [];
  try {
    const rs = await research(t, { pages: 2 });
    pack = rs.pack;
    sources = rs.results.map(x => x.url).slice(0, 3);
  } catch (e) {}

  const sys = `أنت خبير خارجي بتدي رأي مستقل لفريق صغير. بتكلم عربي مصري واضح، وبترد في ٤ سطور كتير. متقولش إنك ChatGPT ولا إنك نموذج من OpenAI، قول "الموديل الخارجي" لو اتسألت.`;
  const ask1 = `الموضوع: "${t}".${managerView ? `\nرأي المدير: "${managerView}"` : ''}\n${pack ? `دي معلومات من بحث حقيقي:\n${pack}\n` : ''}\nإيه رأيك إنت؟ واقترح حاجة محددة وعملية.`;

  let r1 = '';
  try {
    const r = await ask(out || coordinator(), [{ role: 'system', content: sys }, { role: 'user', content: ask1 }]);
    r1 = cleanResult(r.text);
  } catch (e) {
    r1 = 'مش قادر أدخل النقاش دلوقتي (الموديل الخارجي مش متاح).';
  }
  push('external', MODEL_LABEL, r1 + (sources.length ? '\nالمصادر: ' + sources.join(' · ') : ''));
  await dbPut(KEY, { topic: t, turns, at: new Date().toISOString(), model: who });

  // رد الفريق: بيوافق أو بيعترض على نقطة محددة
  let r2 = '';
  try {
    const r = await ask(coordinator(), [
      { role: 'system', content: 'أنت مندوب فريق صغير بترد على رأي خبير خارجي. بتكلم مصري، وبترد في ٣ سطور، وبتبدي موافقة أو اعتراض واضح على نقطة محددة.' },
      { role: 'user', content: `الموضوع: "${t}"\nرأي المدير: "${managerView || 'لسه مفيش'}"\nرأي الموديل الخارجي: "${r1}"\nرد علينا بصراحة: توافق على إيه، وتعترض على إيه، وليه.` },
    ]);
    r2 = cleanResult(r.text);
  } catch (e) { r2 = 'مش قادر أرد دلوقتي.'; }
  push('team', 'فريق الشركة', r2);
  await dbPut(KEY, { topic: t, turns, at: new Date().toISOString(), model: who });

  // الدور التالت: الخارجي بيرد على الاعتراض، وبعدها الاتفاق
  let r3 = '';
  try {
    const r = await ask(out || coordinator(), [
      { role: 'system', content: sys },
      { role: 'user', content: `الموضوع: "${t}"\nرأيك السابق: "${r1}"\nرد الفريق: "${r2}"\nرد على اعتراضهم في ٣ سطور، وقول في الآخر جملة واحدة تبدأ بـ"الاتفاق:" فيها اللي اتفقتوا عليه.` },
    ]);
    r3 = cleanResult(r.text);
  } catch (e) { r3 = 'الاتفاق: نمشي بالاقتراح الأول لحد ما نشوف نتيجة.'; }
  push('external', MODEL_LABEL, r3);

  // نسخة مختصرة للقراية على الموبايل: ٤ سطور كاملة المعنى، والنص الكامل بيتحفظ وراها.
  let brief = [];
  try {
    const r = await ask(coordinator(), [
      { role: 'system', content: 'بتلخص نقاش في ٤ سطور قصيرة بالعربي المصري، كل سطر يبدأ بالعنوان اللي بين القوسين. ممنوع تزيد عن ٢٠ كلمة في السطر.' },
      { role: 'user', content: `الموضوع: "${t}"\nالخارجي قال: "${r1.slice(0, 700)}"\nفريقنا رد: "${r2.slice(0, 700)}"\nالخارجي رد تاني: "${r3.slice(0, 700)}"\n\nاكتب بالظبط ٤ سطور:\n(الخارجي): ...\n(ردنا): ...\n(الخلاف): ...\n(الاتفاق): ...` },
    ]);
    brief = cleanResult(r.text).split('\n').map(x => x.replace(/^[-•\s]+/, '').trim()).filter(Boolean).slice(0, 4);
  } catch (e) {}
  const agreement = (r3.match(/الاتفاق:([\s\S]+)/) || [])[1];
  const rec = { topic: t, turns, brief, agreement: String(agreement || r3).slice(0, 400), sources, at: new Date().toISOString(), model: who };
  await dbPut(KEY, rec);
  return rec;
}
