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
  const rows = (await dbList('grp:')).map(r => r.data || {}).filter(g => g.id);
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
  const r = await ask(coordinator(), [
    { role: 'system', content: `أنت ${p.name} (${p.role}) في جروب نقاش اسمه "${g.name}". بتتكلم مصري طبيعي، ردود قصيرة من ٢ لـ ٤ سطور، عن الموضوع نفسه. ممنوع تتكلم عن مهام أو تنفيذ أو نشر — ده جروب كلام.` },
    { role: 'user', content: `كلام الجروب لحد دلوقتي:\n${transcript(g)}\n\nمحمد بيقول دلوقتي: "${hisText}"\nرد عليه بالاسم من غير مقدمات.` },
  ]);
  return cleanResult(r.text).slice(0, 600);
}

// بنرد بعضوين: إنستنكت + واحد بالتناوب، وكل رد بيتحفظ أول ما يوصل
export async function answer(id, hisText) {
  const g0 = await get(id);
  if (!g0) return;
  const others = MEMBERS.filter(m => m !== 'instinct');
  const second = others[(Number(g0.turns) || 0) % others.length];
  for (const mid of ['instinct', second]) {
    try {
      const text = await one(await get(id), mid, hisText);
      if (!text) continue;
      const p = ID[mid];
      await post(id, { who: p.name, num: p.num, text, kind: 'reply', member: mid });
    } catch (e) {
      await post(id, { who: 'إنستنكت', num: '00', text: 'مش قادر أرد دلوقتي — الموديل المجاني واقف مؤقتًا. جرّب تبعتها تاني بعد شوية.', kind: 'error' });
      break;
    }
  }
  const g = await get(id);
  if (g) await dbPut(G(id), { ...g, turns: (Number(g.turns) || 0) + 1, upd: Date.now() });
}
