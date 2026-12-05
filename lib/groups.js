// جروبات النقاش: مساحة كلام لوحدها جنب المشاريع. اسم = موضوع، والأعضاء بيتكلموا فيه.
// مفيش مراحل ولا نشر — كلام بس.
import { dbGet, dbPut, dbList } from './store.js';
import { ID } from './identity.js';
import { ask, cleanResult, coordinator } from './company.js';

const G = (id) => 'grp:' + String(id || '');
export const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const MEMBERS = ['instinct', 'mohamed', 'zylaro'];

export async function create(name) {
  const nm = String(name || '').trim().slice(0, 80);
  if (!nm) throw new Error('اكتب اسم الجروب (الموضوع) الأول.');
  const rec = { id: newId(), name: nm, msgs: [], at: Date.now(), upd: Date.now(), turns: 0 };
  await dbPut(G(rec.id), rec);
  return rec;
}

export async function get(id) {
  return await dbGet(G(id));
}

export async function list() {
  const rows = (await dbList('grp:')).map(r => r.data || {}).filter(g => g.id && !g.deleted);
  return rows.sort((a, b) => Number(b.upd || b.at || 0) - Number(a.upd || a.at || 0));
}

export async function post(id, msg) {
  const g = await get(id);
  if (!g) return null;
  g.msgs = [...(g.msgs || []), { at: Date.now(), ...msg }].slice(-400);
  g.upd = Date.now();
  await dbPut(G(g.id), g);
  return g;
}

const transcript = (g) => (g.msgs || []).slice(-12).map(m => `${m.who}: ${m.text}`).join('\n');

// رد عضو واحد في الجروب، بنفس شخصيته، عن الموضوع نفسه
async function one(g, memberId, hisText) {
  const p = ID[memberId] || ID.instinct;
  // دور ثابت لكل عضو في أي رد: واحد يقول خطوة، واحد يقول تفصيلة تنفيذ، واحد يقول تحذير.
const JOBS = {
  instinct: 'دورك في الرد ده: خطوة عملية واحدة محددة (إيه اللي هيتعمل النهاردة بالظبط وإزاي) + ترتيب الأولويات. ممنوع تسأل أي سؤال، وممنوع تنتهي بعلامة استفهام.',
  mohamed: 'دورك في الرد ده: تفصيلة تنفيذية واحدة (اسم ملف أو مكان أو طريقة تسليم) وإنت بادئ منها فعلاً. ممنوع تسأل أي سؤال، وممنوع تنتهي بعلامة استفهام.',
  zylaro: 'دورك في الرد ده: تحذير واحد محدد من حاجة ممكن تفشل وإزاي نتأكد منها. سؤال واحد بالكتير، وبس لو مفيش طريقة تتأكد غير كده.',
};

// الردود اللي الأعضاء التانيين قالوها على الرسالة دي تحديدًا
  const all = g.msgs || [];
  let lastMine = -1;
  for (let i = all.length - 1; i >= 0; i--) { if (all[i] && all[i].me) { lastMine = i; break; } }
  const said = all.slice(lastMine + 1)
    .filter(m => m && m.kind === 'reply' && m.member && m.member !== memberId && m.text)
    .map(m => `${m.who}: ${String(m.text).replace(/\s+/g, ' ').slice(0, 160)}`);
  const r = await ask(coordinator(), [
    { role: 'system', content: `أنت ${p.name} (${p.role}) في جروب نقاش اسمه "${g.name}". بتتكلم مصري طبيعي، ردود قصيرة من سطرين لـ ٣ سطور، عن الموضوع نفسه. ده جروب كلام — متتكلمش عن مراحل ولا نشر. ${FOCUS[memberId] || ''}\nقواعد صارمة: (١) ممنوع تبدأ بنفس كلمات اللي قبلك وممنوع تكرر جملتهم؛ لو عضو قال فكرة، قول حاجة تانية خالص. (٢) ردك لازم يبان إنه منك إنت: سؤال مختلف، أو خطوة عملية مختلفة، أو تحذير من حاجة محددة. (٣) لو محمد طلب حاجة في التطبيق نفسه، متقولوش "مش هينفع" — قول إن الفريق هيعملها. (٤) ${JOBS[memberId] || ''} (٥) لو اللي قبلك بدأ بـ "محمد،" إنت متبدأش بيها؛ ادخل في المعنى على طول.` },
    { role: 'user', content: `كلام الجروب لحد دلوقتي:\n${transcript(g)}\n\n${said.length ? 'الأعضاء التانيين ردوا خلاص على الرسالة دي وقالوا:\n' + said.join('\n') + '\n(ممنوع تكرر أي جملة من دول — قول حاجة مختلفة أو اختلف معاهم بالاسم)\n\n' : ''}محمد بيقول دلوقتي: "${hisText}"\n${JOBS[memberId] ? 'دورك الثابت: ' + JOBS[memberId] + ' ' : ''}رد عليه، من غير مقدمات، وبجملة واحدة جديدة.` },
  ]);
  return cleanResult(r.text).slice(0, 600);
}

// التلاتة بيردوا على كل رسالة، واحد ورا التاني، وكل رد بيتحفظ أول ما يوصل
export const ORDER = ['instinct', 'mohamed', 'zylaro'];
export const nextMember = (m) => {
  const i = ORDER.indexOf(String(m || ''));
  return i >= 0 && i < ORDER.length - 1 ? ORDER[i + 1] : '';
};

export async function replyOne(id, hisText, memberId) {
  const g = await get(id);
  if (!g) return '';
  const mid = ORDER.includes(String(memberId || '')) ? memberId : 'instinct';
  // لو العضو ده رد خلاص على آخر رسالة، مش بنرد تاني (بيمنع الرد المكرر لو الطابور أعاد الرسالة)
  {
    const all0 = g.msgs || [];
    let lastMine0 = -1;
    for (let i = all0.length - 1; i >= 0; i--) { if (all0[i] && all0[i].me) { lastMine0 = i; break; } }
    if (lastMine0 >= 0 && all0.slice(lastMine0 + 1).some(m => m && m.member === mid)) return '';
  }
  const p = ID[mid];
  try {
    const text = await one(g, mid, hisText);
    if (!text) return '';
    await post(id, { who: p.name, num: p.num, text, kind: 'reply', member: mid });
    return text;
  } catch (e) {
    await post(id, { who: p.name, num: p.num, text: 'مش قادر أرد دلوقتي — الموديل المجاني واقف مؤقتًا. ابعت تاني بعد شوية.', kind: 'error', member: mid });
    return '';
  }
}

// مسار مباشر (لو الطابور مش متاح): التلاتة بالترتيب
export async function answer(id, hisText) {
  for (const mid of ORDER) await replyOne(id, hisText, mid);
  const g = await get(id);
  if (g) await dbPut(G(id), { ...g, turns: (Number(g.turns) || 0) + 1, upd: Date.now() });
}

export async function remove(id) {
  const g = await get(id);
  if (!g) return false;
  await dbPut(G(id), { ...g, deleted: true, msgs: [], upd: Date.now() });
  return true;
}

// فتح موضوع في الجروب: التلاتة يتكلموا فيه واحد ورا التاني، كل واحد من زاويته
const FOCUS = {
  instinct: 'نظرة المدير: ترتيب الأولويات، تجربة الطالب من أول ما يفتح لحد ما يذاكر، وأهم ٣ حاجات تتعمل الأول.',
  mohamed: 'نظرة التنفيذ: إزاي الحاجة دي تتعمل فعلاً على الموقع والتطبيق، والملفات والخطوات، وأسئلة التدريب وتصحيحها.',
  zylaro: 'نظرة المراجعة: اللي ممكن يغيّر النتيجة فعلاً، والتجربة على الموبايل، وإزاي نقيس إن التغيير نجح.',
};

export async function topicTurn(id, { topic = '', brief = '', member = 'instinct' } = {}) {
  const g = await get(id);
  if (!g) return '';
  const mid = ORDER.includes(String(member || '')) ? member : 'instinct';
  const p = ID[mid];
  const t = String(topic || '').slice(0, 120);
  const said = (g.msgs || []).filter(m => m && m.kind === 'topic' && m.topicRef === t)
    .map(m => `${m.who}: ${String(m.text || '').replace(/\s+/g, ' ').slice(0, 200)}`);
  try {
    const r = await ask(coordinator(), [
      { role: 'system', content: `أنت ${p.name} (${p.role}) في جروب «${g.name}». بتتكلم مصري طبيعي في سطرين لـ ٤ سطور، وبترد على الموضوع نفسه. ممنوع تكرر أي جملة قالها غيرك، وممنوع تقول "مش هينفع" — قول رأيك وخطتك. ${FOCUS[mid] || ''}` },
      { role: 'user', content: `الموضوع: ${t}\nالمعطيات الحقيقية: ${String(brief || '').slice(0, 700)}\n${said.length ? 'اللي اتقال خلاص:\n' + said.join('\n') + '\n(زوّد نقطة جديدة، وممنوع التكرار)\n' : ''}اتكلم دلوقتي من زاويتك إنت، ووجّه كلامك لمحمد.` },
    ]);
    const text = cleanResult(r.text).slice(0, 700);
    if (!text) return '';
    await post(id, { who: p.name, num: p.num, text, kind: 'topic', topicRef: t, member: mid });
    return text;
  } catch (e) {
    await post(id, { who: p.name, num: p.num, text: 'مش قادر أتكلم دلوقتي — الموديل المجاني واقف مؤقتًا.', kind: 'error', member: mid });
    return '';
  }
}
