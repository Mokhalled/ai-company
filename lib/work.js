// تنفيذ حقيقي: التقسيم بيتحوّل بنود، وكل بند بيتنفذ بمكالمة موديل، وبيطلع ملف،
// والعضو بيعلن "خلصت الجزء ده" في شات المشروع والاجتماع، وبعدها بيكمل للبند اللي بعده على طول.
import { dbGet, dbPut } from './store.js';
import { ask, cleanResult, coordinator, gptSeat } from './company.js';
import { ID } from './identity.js';
import * as project from './project.js';

const ART = (id) => 'art:' + id;
export const newArtId = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const send = async (env, msg) => { if (env && env.RUNQ) await env.RUNQ.send(msg); };

const MEMBERS = ['instinct', 'mohamed', 'zylaro'];
const persona = (id) => {
  const p = ID[id] || ID.instinct;
  return `أنت ${p.name}${p.num ? ' #' + p.num : ''}، ${p.role}، في فريق صغير مع محمد صاحب القرار. بتكتب مصري طبيعي ومباشر، من غير أي كلام عن إنك نموذج أو AI.`;
};

// تقسيم المهمة لبنود، كل بند لعضو واحد
export async function plan(task) {
  const lines = [];
  try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: 'أنت منسق فريق. بتقسّم المهمة لـ٣ بنود تنفيذ صغيرة، وكل بند بيتنفذ لوحده. ردك ٣ سطور بس بالشكل: عضو|عنوان البند|أول خطوة' },
      { role: 'user', content: `المهمة: "${task}"\nالأعضاء: ${MEMBERS.map(m => ID[m].name).join('، ')}. قسّمها ٣ بنود.` },
    ]);
    const txt = cleanResult(r.text);
    for (const line of txt.split('\n')) {
      const parts = line.split('|').map(x => x.trim()).filter(Boolean);
      if (parts.length >= 2) lines.push({ by: parts[0], title: parts[1].slice(0, 80), first: (parts[2] || '').slice(0, 120) });
    }
  } catch (e) {}
  if (!lines.length) {
    lines.push(
      { by: ID.instinct.name, title: 'تنفيذ البند الأول: توصيل الشغل بالشات', first: 'نكتب البند الأول وننفذه' },
      { by: ID.mohamed.name, title: 'كتابة المحتوى النهائي', first: 'نجمع المطلوب ونكتب' },
      { by: ID.zylaro.name, title: 'المراجعة والتسليم', first: 'نراجع ونطلع الملف' },
    );
  }
  return lines.slice(0, 3).map((x, i) => {
    const found = MEMBERS.find(m => ID[m].name === x.by || m === x.by) || MEMBERS[i % MEMBERS.length];
    return { n: i + 1, by: found, title: x.title, first: x.first };
  });
}

// تنفيذ بند واحد: مكالمة موديل، ملف، وإعلان في الشات
export async function piece(env, { projectId, job, task, item }) {
  const p = ID[item.by] || ID.instinct;
  let text = '';
  try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: `${persona(item.by)} بتسلم بند واحد النهارده، وبترد بالعربي المصري في حدود ١٢ سطر، بدون عناوين إنجليزية.` },
      { role: 'user', content: `المشروع: "${task}"\nبندك إنت: "${item.title}"\nأول خطوة كانت: ${item.first}\nنفّذ البند واكتب اللي عملته بالتفصيل اللي ينفع يتحوّل ملف.` },
    ]);
    text = cleanResult(r.text).slice(0, 3000);
  } catch (e) {
    text = 'مش قادر أنفذ البند دلوقتي: ' + String((e && e.message) || e).slice(0, 120);
  }
  const artId = newArtId();
  await dbPut(ART(artId), { id: artId, title: item.title, by: p.name, num: p.num, text, job, projectId, at: Date.now() });
  const link = '/api/piece?id=' + artId;
  if (projectId) {
    await project.post(projectId, { who: p.name, num: p.num, text: `خلصت الجزء ده: ${item.title}`, file: link, artId, kind: 'done-piece' });
  }
  try {
    const { appendTurn } = await import('./meet.js');
    await appendTurn({ w: p.name, num: p.num, t: `خلصت الجزء ده: ${item.title} — الملف: ${link}` });
  } catch (e) {}
  return { artId, link, text };
}

export async function close(projectId) {
  await project.post(projectId, { who: 'إنستنكت', num: '00', text: 'كل بنود الخطة اتنفذت، وكل ملف في مكانه فوق.', kind: 'done-all' });
  const p = await project.get(projectId);
  if (p) await dbPut('proj:' + p.id, { ...p, status: 'done', upd: Date.now() });
}

// نقاش حقيقي جوه المشروع: كل عضو بيتكلم بنفسه وبيرد على اللي قبله بالاسم
export async function discuss(projectId, { members = MEMBERS } = {}) {
  const p = await project.get(projectId);
  if (!p) throw new Error('مفيش مشروع بالرقم ده.');
  for (const id of members) {
    const me = ID[id] || ID.instinct;
    const cur = await project.get(projectId);
    const thread = (cur.msgs || []).slice(-8).map(m => `${m.who}: ${m.text}`).join('\n');
    const prev = [...(cur.msgs || [])].reverse().find(m => m.who !== me.name && m.kind !== 'split');
    let text = '';
    try {
      const seat = gptSeat();
      const r = await ask(seat || coordinator(), [
        { role: 'system', content: `${persona(id)} إنت في اجتماع شغل على المشروع ده. بتتكلم مصري طبيعي، جملتين أو تلاتة، وبترد على آخر واحد اتكلم بالاسم.` },
        { role: 'user', content: `المشروع: "${cur.task}"\nالمحادثة:\n${thread}\n\n${prev ? 'رد على ' + prev.who + ' على اللي قاله، ' : ''}وقول إنت شايف نعمل إيه في الجزء اللي يخصك.` },
      ]);
      text = cleanResult(r.text).slice(0, 800);
    } catch (e) { text = 'معلش، مش قادر أرد دلوقتي.'; }
    await project.post(projectId, { who: me.name, num: me.num, text, kind: 'talk' });
  }
  return project.get(projectId);
}

export async function discussOne(projectId, memberId) {
  const id = MEMBERS.includes(memberId) ? memberId : MEMBERS[0];
  const me = ID[id] || ID.instinct;
  const cur = await project.get(projectId);
  if (!cur) return null;
  const thread = (cur.msgs || []).slice(-8).map(m => `${m.who}: ${m.text}`).join('\n');
  const prev = [...(cur.msgs || [])].reverse().find(m => m.who !== me.name && m.kind !== 'split');
  let text = '';
  try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: `${persona(id)} إنت في اجتماع شغل على المشروع ده. بتتكلم مصري طبيعي، جملتين أو تلاتة، وبترد على آخر واحد اتكلم بالاسم.` },
      { role: 'user', content: `المشروع: "${cur.task}"\nالمحادثة:\n${thread}\n\n${prev ? 'رد على ' + prev.who + ' على اللي قاله، ' : ''}وقول إنت شايف نعمل إيه في الجزء اللي يخصك.` },
    ]);
    text = cleanResult(r.text).slice(0, 800);
  } catch (e) { text = 'معلش، مش قادر أرد دلوقتي.'; }
  const prevId = prev && prev.id !== undefined ? prev.id : null;
  await project.post(projectId, { who: me.name, num: me.num, text, kind: 'talk', replyTo: prevId });
  return { who: me.name, text };
}
