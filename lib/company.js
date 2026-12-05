// Shared pipeline: providers, fallback, meeting -> split -> work -> review -> final.
// Used by the local dev server (server.js) and the serverless function (api/run.js).

import { TEAMS } from './rooms.js';
import { memoryFor } from './memory.js';

const E = process.env;
const DEFS = [
  { id: 'gemini', name: 'Gemini', key: E.GEMINI_API_KEY, url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: E.GEMINI_MODEL || 'gemini-3.5-flash-lite' },
  { id: 'groq', name: 'Groq Llama', key: E.GROQ_API_KEY, url: 'https://api.groq.com/openai/v1/chat/completions', model: E.GROQ_MODEL || 'llama-3.3-70b-versatile' },
  { id: 'cerebras', name: 'Cerebras Llama', key: E.CEREBRAS_API_KEY, url: 'https://api.cerebras.ai/v1/chat/completions', model: E.CEREBRAS_MODEL || 'llama-3.3-70b' },
  // OpenRouter free models: a second free provider, so a Gemini daily cap falls through
  // to a real answer instead of a dead end. Tries each free model in turn.
  { id: 'openrouter', name: 'OpenRouter Free', key: E.OPENROUTER_API_KEY, url: 'https://openrouter.ai/api/v1/chat/completions',
    model: E.OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free',
    models: (E.OPENROUTER_MODELS ? String(E.OPENROUTER_MODELS).split(',').map(x => x.trim()).filter(Boolean) : ['nvidia/nemotron-3-ultra-550b-a55b:free', 'particle-ai/particle-1:free', '~recursive/flint-latest:free']) },
];

// Only providers whose key looks real: an empty or placeholder env var must not
// create a phantom team member that fails every call.
let providers = DEFS.filter(p => p.key && String(p.key).trim().length >= 16);
export const DEMO = providers.length === 0;
if (DEMO) providers = ['A', 'B', 'C'].map(x => ({ id: 'demo' + x, name: 'Demo-' + x, demo: true }));

const exhausted = new Map(); // provider id -> day it hit its cap
const today = () => new Date().toISOString().slice(0, 10);
export const isOut = p => exhausted.get(p.id) === today();
// What the user reads must be clean Arabic: no English SUMMARY block, no markdown
// headings, no model names. The raw text stays in the run log behind the fold.
export function cleanResult(text) {
  let s = String(text || '');
  s = s.replace(/\n\s*#*\s*(SUMMARY|FINAL RESULT)\b[\s\S]*$/i, '');
  s = s.replace(/^\s*#*\s*FINAL RESULT[^\n]*\n/i, '');
  s = s.replace(/^#{1,6}\s*/gm, '');
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1');
  s = s.replace(/^\s*[-*]\s+/gm, '• ');
  s = s.replace(/\b(Gemini|Groq|Cerebras|OpenRouter|Demo-[ABC])\b/g, '');
  s = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return s;
}

export const team = () => providers.map(p => ({ id: p.id, name: p.name, model: p.model || null, exhausted: isOut(p) }));

function demo(p, messages) {
  const last = messages[messages.length - 1].content;
  const strengths = { demoA: 'planning and structure', demoB: 'writing and explanation', demoC: 'checking details and edge cases' };
  if (last.includes('[MEETING]')) return `I am strongest at ${strengths[p.id]}. (demo output, add a free API key for real answers)`;
  if (last.includes('[SPLIT]')) return JSON.stringify({ subtasks: providers.map((m, i) => ({ owner: m.id, title: ['Plan', 'Draft', 'Edge cases'][i % 3], instructions: 'Do the ' + ['plan', 'draft', 'edge-case check'][i % 3] + ' part.' })) });
  if (last.includes('[WORK]')) return `Demo result from ${p.name}. Real models will produce the actual content here.`;
  if (last.includes('[REVIEW]')) return 'Demo review: parts look consistent. No blocking issues.';
  if (last.includes('[FINAL]')) return 'FINAL RESULT\nDemo final answer merging all parts.\n\nSUMMARY\nDemo run finished. Add a free key to .env to use real models.';
  return 'demo';
}

async function once(p, messages) {
  const list = (p.models && p.models.length) ? p.models : [p.model];
  let lastErr = null;
  for (const m of list) {
    const r = await fetch(p.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.key },
      body: JSON.stringify({ model: m, messages, temperature: 0.5, max_tokens: 1500 }),
      signal: AbortSignal.timeout(60000),
    });
    if (r.status === 429 || r.status === 402 || r.status === 403) { const e = new Error('cap ' + r.status); e.cap = true; e.model = m; lastErr = e; continue; } // this free model is rate-limited: try the next one
    if (r.status === 401) { const e = new Error(p.id + ' rejected its key (401)'); e.cap = true; throw e; } // drop a bad provider for the day
    if (!r.ok) { lastErr = new Error(p.id + ' ' + m + ' HTTP ' + r.status + ' ' + (await r.text()).slice(0, 160)); continue; }
    const j = await r.json();
    const txt = j.choices?.[0]?.message?.content?.trim() || '';
    if (txt) return txt;
    lastErr = new Error(p.id + ' ' + m + ' returned an empty answer');
  }
  throw lastErr || new Error(p.id + ' could not answer');
}

async function callOne(p, messages) {
  if (p.demo) return demo(p, messages);
  try { return await once(p, messages); }
  catch (e) {
    if (e.cap) throw e;
    await new Promise(r => setTimeout(r, 1500)); // one retry on a transient 5xx / network blip
    return once(p, messages);
  }
}

async function ask(pref, messages, log) {
  const order = [pref, ...providers.filter(p => p !== pref)].filter(p => !isOut(p));
  if (!order.length) throw new Error('انتهى رصيد النموذج المجاني لهذا اليوم (All free providers hit their daily limit). جرّب غدًا أو أضف مفتاحًا مجانيًا آخر.');
  for (const p of order) {
    try { return { text: await callOne(p, messages), by: p }; }
    catch (e) {
      if (e.cap) { exhausted.set(p.id, today()); log(`⚠ ${p.name} hit its daily/rate cap, switching to another provider`); }
      else log(`⚠ ${p.name} failed (${e.message.slice(0, 80)}), trying another`);
    }
  }
  throw new Error('لم يستطع أي نموذج الرد الآن (no provider could answer). جرّب بعد قليل.');
}

// A meeting: each team speaks, they answer each other, the coordinator decides.
export async function discuss(topic, { manager = '', teamNotes = {}, log = () => {} } = {}) {
  const coord = providers.find(p => !isOut(p)) || providers[0];
  const stamp = () => new Date().toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });
  const mgr = manager ? `توجيهات المدير العامة: ${manager}\n` : '';
  const who = (t) => `أنت ${t.name} من ${t.team} في شركة صغيرة، وطبعك: ${t.role}. بتتكلم مصري طبيعي وبتكلم المدير باسمه محمد. طريقتك في الكلام: ${t.voice}. ممنوع تقول إنك نموذج أو AI أو تتكلم عن نفسك كسيستم أو فريق.${teamNotes[t.id] ? ` توجيه المدير لك: ${teamNotes[t.id]}.` : ''}`;

  const msgs = [];
  const first = await Promise.all(TEAMS.map(async (t) => {
    const r = await ask(coord, [
      { role: 'system', content: `${who(t)} اتكلم بالعربي المصري، جملتين على الأكثر، كأنك بتكلم زميل في الشغل.` },
      { role: 'user', content: `${mgr}موضوع الاجتماع: "${topic}"\nقوله يا محمد رأيك: هتعمل إيه في الموضوع ده، ومحتاج إيه من زمايلك (سلمى، ياسر، أحمد).` }], m => log(m));
    return { w: t.name, t: r.text };
  }));
  msgs.push(...first);

  const seen = first.map(x => `${x.w}: ${x.t}`).join('\n');
  const second = await Promise.all(TEAMS.map(async (t) => {
    const r = await ask(coord, [
      { role: 'system', content: `أنت ${t.name} من ${t.team}. ${t.role}. طريقتك: ${t.voice}. رد بجملة أو جملتين بالعربي المصري، وكلّم زمايلك بأسمائهم.` },
      { role: 'user', content: `موضوع الاجتماع: "${topic}"\nاللي قالوه:\n${seen}\nردّ على اللي يخصك، اتفق أو اعترض باختصار، وقول لمحمد إنك هتعمل إيه.` }], m => log(m));
    return { w: t.name, t: r.text };
  }));
  msgs.push(...second);

  const dec = await ask(coord, [
    { role: 'system', content: 'أنت منسق الشركة، بتتكلم مصري طبيعي مع المدير محمد. اكتب قرار الاجتماع في 2-3 جمل: هنعمل إيه، ومين مسؤول عن إيه. من غير كلام عن نماذج أو أنظمة.' },
    { role: 'user', content: `موضوع الاجتماع: "${topic}"\nالنقاش:\n${msgs.map(m => `${m.w}: ${m.t}`).join('\n')}` }], m => log(m));

  return { topic: String(topic).slice(0, 160), at: stamp(), msgs, decision: cleanResult(dec.text) };
}

// Runs the whole company for one task and returns everything the page shows.
export async function runTask(task, opts = {}) {
  const { memory = null, onStage = () => {} } = opts;
  const events = [];
  const say = (stage, who, msg) => events.push({ stage, who, msg });
  const log = (stage, msg) => events.push({ stage, msg });

  const coord = providers.find(p => !isOut(p)) || providers[0];
  log('meeting', `Coordinator: ${coord.name}. Team: ${providers.map(p => p.name).join(', ')}`);

  // 1. meeting
  onStage('meeting');
  const strengths = {};
  await Promise.all(TEAMS.map(async t => {
    const r = await ask(coord, [
      { role: 'system', content: `أنت ${t.name} من ${t.team} في شركة صغيرة، وطبعك: ${t.role}. بتتكلم مصري طبيعي وبتكلم المدير باسمه محمد. طريقتك في الكلام: ${t.voice}. ممنوع تقول إنك نموذج أو AI أو تتكلم عن نفسك كسيستم.` },
      { role: 'user', content: `موضوع الشغل: "${task}"\nفي جملتين بالعربي المصري: إيه أقوى حاجة تعملها في الموضوع ده، وهتاخد أنهي جزء؟` }], m => log('meeting', m));
    strengths[t.id] = r.text;
    say('meeting', t.name, r.text);
  }));

  // 2. split by the coordinator: one part per team, so every team room gets its own work
  onStage('split');
  const ids = TEAMS.map(t => t.id).join(', ');
  const sp = await ask(coord, [
    { role: 'system', content: 'You are the coordinator of a small AI company. Reply with JSON only.' },
    { role: 'user', content: `[SPLIT] Task: "${task}"\nThe teams:\n${TEAMS.map(t => `${t.id}: ${t.name} — ${t.role}`).join('\n')}\nTeam strengths:\n${providers.map(p => `${p.id}: ${strengths[p.id]}`).join('\n')}\nSplit the task into ${TEAMS.length} non-overlapping subtasks, one per team (owners: ${ids}). Reply ONLY with JSON: {"subtasks":[{"owner":"<team id>","title":"...","instructions":"..."}]}` }], m => log('split', m));
  let subtasks;
  try {
    subtasks = JSON.parse(sp.text.match(/\{[\s\S]*\}/)[0]).subtasks;
    if (!Array.isArray(subtasks) || !subtasks.length) throw 0;
  } catch {
    log('split', 'Coordinator split was not valid JSON, using an even split');
    subtasks = TEAMS.map((t, i) => ({ owner: t.id, title: `الجزء ${i + 1}`, instructions: `أنجز الجزء ${i + 1} من ${TEAMS.length} من المهمة بدور ${t.name}.` }));
  }
  subtasks.forEach(s => say('split', coord.name, `${s.owner}: ${s.title} — ${s.instructions}`));

  // 3. work
  const parts = await Promise.all(subtasks.map(async (s, i) => {
    const t = TEAMS.find(x => x.id === s.owner) || TEAMS[i % TEAMS.length];
    const p = providers.find(x => !isOut(x)) || coord;
    onStage('work:' + t.id);
    const mem = memoryFor(memory, t.id);
    if (mem) log('work', `${t.name} قرأ ذاكرته قبل الشغل: ${mem.slice(0, 140)}`);
    const r = await ask(p, [
      { role: 'system', content: `أنت ${t.name} من ${t.team}. ${t.role}. أنجز الجزء المخصص لك فقط وأخرج المحتوى النهائي بالعربي، بجودة تسليم لصاحب شغل حقيقي، ومن غير أي كلام عن نفسك.${mem ? '\n' + mem : ''}` },
      { role: 'user', content: `[WORK] المهمة الكاملة: "${task}"\nجزؤك: ${s.title}\nالتعليمات: ${s.instructions}` }], m => log('work', m));
    say('work', t.name, `أنجز: ${s.title}`);
    return { ...s, team: t.id, by: t.name, text: r.text };
  }));

  // 4. review, each part by a different member
  const reviews = await Promise.all(parts.map(async (pt) => {
    const rev = TEAMS[(TEAMS.findIndex(x => x.id === pt.team) + 1) % TEAMS.length];
    const p = providers.find(x => !isOut(x)) || coord;
    onStage('review');
    const r = await ask(p, [
      { role: 'system', content: `أنت ${rev.name} من ${rev.team}. ${rev.role}. راجع باختصار وبصراحة.` },
      { role: 'user', content: `[REVIEW] المهمة: "${task}"\nالجزء "${pt.title}" من ${pt.by}:\n${pt.text}\n\nاذكر المشاكل أو النواقص المحددة، أو اكتب OK.` }], m => log('review', m));
    say('review', rev.name, `مراجعة "${pt.title}": ${r.text}`);
    return { title: pt.title, reviewer: rev.name, text: r.text };
  }));

  // 5. final by the coordinator
  onStage('final');
  const fin = await ask(coord, [
    { role: 'system', content: 'You are the coordinator. Merge the parts into one coherent final result, applying the reviewers\' fixes.' },
    { role: 'user', content: `[FINAL] Task: "${task}"\n\nParts:\n${parts.map(p => `## ${p.title} (${p.by})\n${p.text}`).join('\n\n')}\n\nReviews:\n${reviews.map(r => `- ${r.title}: ${r.text}`).join('\n')}\n\nأخرج النتيجة النهائية كاملة ومدمجة، بالعربية فقط، بدون أي عناوين إنجليزية، وبدون قسم SUMMARY، وبدون ذكر أسماء النماذج مثل Gemini، وبدون رموز ##. اكتب النتيجة مباشرة كما سيقرأها صاحب المشروع.` }], m => log('final', m));
  say('final', coord.name, 'Done');

  return { coordinator: coord.name, team: team(), events, parts, reviews, result: cleanResult(fin.text), demo: DEMO };
}

// The private room: one assistant voice, one conversation, kept out of the teams.
export async function privateChat(history) {
  const pref = providers.find(p => !isOut(p)) || providers[0];
  const sys = 'أنت المساعد الشخصي لمحمد، في محادثة خاصة بينكما وحدكما. بتتكلم مصري بسيط وودود، باختصار ووضوح، وبتكلمه باسمه. ممنوع تقول إنك نموذج أو AI. لا تذكر الفرق ولا الاجتماعات، ولا تفترض أن ما يقال هنا سيشارك مع أي طرف آخر.';
  const msgs = [{ role: 'system', content: sys }, ...history.slice(-8).map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t }))];
  const r = await ask(pref, msgs, () => {});
  return cleanResult(r.text);
}
