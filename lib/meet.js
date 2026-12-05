// الاجتماع المفتوح: محمد بيتكلم جوّه الاجتماع، والثلاثة بيردوا عليه، وكلامه بيوجّه
// الشغل اللي شغال في نفس اللحظة.
import { dbGet, dbPut } from './store.js';
import { ask, cleanResult, coordinator } from './company.js';
import { TEAMS } from './rooms.js';
import { ID } from './identity.js';

const ROSTER = ['instinct', 'mohamed', 'zylaro'];
const LIVE = new Set(['instinct']); // إنستنكت بيرد لحظياً، وهو اللي بيشغّل الموديل كأداة
const blank = () => ({ topic: 'اجتماع مفتوح', at: '', msgs: [], decision: '' });
export const load = async () => {
  const m = (await dbGet('meeting')) || blank();
  return { ...blank(), ...m, msgs: Array.isArray(m.msgs) ? m.msgs.slice(-24) : [] };
};

export async function say(text, { jobId = '' } = {}) {
  const t = String(text || '').trim().slice(0, 1200);
  if (!t) throw new Error('اكتب رسالة أولا.');
  const m = await load();
  m.msgs.push({ w: ID.me.name, me: true, t });
  await dbPut('meeting', m);
  if (jobId) await dbPut('steer', { job: jobId, text: t.slice(0, 300), at: Date.now() });

  const thread = m.msgs.slice(-6).map(x => `${x.w}: ${x.t}`).join('\n');
  const replies = await Promise.all(ROSTER.map(async (rid) => {
    const p = ID[rid];
    if (!LIVE.has(rid)) {
      // العضو ده شغله في الطابور (مش موديل): بنسجّل أقوى حاجة عنده من ملفه، مش رد لحظي.
      return { w: p.name, num: p.num, pic: p.pic, reg: true, t: `أنا ${p.name}، ${p.role}. أقوى حاجة عندي: ${(p.takes || []).join('، ')}.` };
    }
    const team = TEAMS.find(t => t.id === rid) || { team: 'اللجنة التنفيذية', role: 'بتبني وتنفذ وبتشغّل الموديلات والأدوات وقت الحاجة' };
    try {
      const r = await ask(coordinator(), [
        { role: 'system', content: `أنت ${p.name} من ${team.team}. ${team.role}. بتتكلم مصري طبيعي مع المدير محمد، جملة أو جملتين، وممنوع تقول إنك نموذج أو AI.` },
        { role: 'user', content: `المحادثة:\n${thread}\n\nرد على محمد مباشرة، وقول لو هتغيّر حاجة في شغلك بسبب كلامه.` },
      ]);
      return { w: p.name, num: p.num, pic: p.pic, t: cleanResult(r.text).slice(0, 1200) };
    } catch (e) {
      return { w: p.name, num: p.num, pic: p.pic, t: 'معلش يا محمد، مش قادر أرد دلوقتي. جرّب تاني بعد شوية.' };
    }
  }));
  m.msgs.push(...replies);
  m.at = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });
  await dbPut('meeting', m);
  return m;
}

// التوجيه اللي محمد كتبه بعد ما المهمة بدأت (لو فيه).
export async function steerFor(run) {
  const s = await dbGet('steer');
  if (!s || !s.text) return '';
  if (s.job && run && s.job !== run.job) return '';
  if (run && Number(s.at) < Number(run.at || 0)) return '';
  return String(s.text).slice(0, 300);
}
