// A run, split into single-step invocations (Cloudflare Queues). Every step is one
// model call: it writes its own row, then a barrier queues the next phase once all
// steps of the current phase have landed. No step is ever queued twice.
import { TEAMS, applyRun, loadRooms, saveRooms, loadManager, loadPrivate } from './rooms.js';
import { ID } from './identity.js';
import { loadMemory, rememberRun, saveMemory, memoryFor } from './memory.js';
import { ask, cleanResult, coordinator, brain, gptSeat } from './company.js';
import { dbGet, dbPut, dbPutOnce, dbList } from './store.js';
import { steerFor } from './meet.js';
import { generateImage, imagesToday } from './art.js';
import { research } from './search.js';
import { beat } from './pulse.js';
import * as work from './work.js';

const RUN = (j) => 'run:' + j;
const STEP = (j, s) => 'step:' + j + ':' + s;
const PHASE = (j, p) => 'phase:' + j + ':' + p;
const TRY = (j, s) => 'try:' + j + ':' + s;
const PREFIX = (j) => 'step:' + j + ':';
const JIDX = (j) => 'jidx:' + j;
const WANT_IMAGE = /(صورة|صور|تصميم|بوستر|لوجو|شعار|غلاف|بوست|إنفوجرافيك|بانر|كارت|image|poster|logo|design|visual|banner)/i;
const needImage = (run) => WANT_IMAGE.test(String((run && run.task) || ''));
const ARABIC_FAIL = 'تعذر إكمال المهمة. جرّب تاني بعد شوية.';

const who = (t) => `أنت ${t.name} من ${t.team} في شركة صغيرة، وطبعك: ${t.role}. بتتكلم مصري طبيعي وبتكلم المدير باسمه محمد. طريقتك في الكلام: ${t.voice}. ممنوع تقول إنك نموذج أو AI أو تتكلم عن نفسك كسيستم أو فريق.`;
const teamOf = (id) => TEAMS.find(t => t.id === id) || TEAMS[0];

// سجل المهام: صف صغير لكل مهمة، عشان الرئيسية تشوف كل الشغل الشغال في نفس الوقت.
async function touch(job, patch) {
  const cur = (await dbGet(JIDX(job))) || {};
  await dbPut(JIDX(job), { ...cur, ...patch, job, upd: Date.now() });
}

export async function listRuns() {
  const rows = await dbList('jidx:');
  const now = Date.now();
  return rows
    .map(r => ({ ...(r.data || {}), job: String((r.data && r.data.job) || r.id.slice(5)) }))
    .filter(r => r.job && now - Number(r.upd || 0) < 3 * 3600 * 1000)
    .sort((a, b) => Number(b.at || 0) - Number(a.at || 0))
    .slice(0, 8)
    .map(r => ({ job: r.job, task: String(r.task || '').slice(0, 90), status: r.status || 'running', stage: r.stage || '', at: Number(r.at || 0) }));
}

// مهمة بتاعة عضو واحد بس: خطوة واحدة على الموديل المجاني، من غير تقسيم ولا اجتماع.
export async function startSolo(env, jobId, task, member) {
  const at = Date.now();
  const id = String(member || 'research');
  await dbPut(RUN(jobId), { job: jobId, task: String(task || '').slice(0, 2000), status: 'running', stage: 'solo:' + id, solo: id, at });
  await touch(jobId, { task: String(task || '').slice(0, 120), status: 'running', stage: 'solo:' + id, at });
  await enqueue(env, { jobId, step: 'solo:' + id });
}

// ---------- starting a run ----------
export async function startRun(env, jobId, task) {
  const at = Date.now();
  await dbPut(RUN(jobId), { job: jobId, task: String(task || '').slice(0, 2000), status: 'running', stage: 'meeting', at });
  await touch(jobId, { task: String(task || '').slice(0, 120), status: 'running', stage: 'meeting', at });
  for (const t of TEAMS) await enqueue(env, { jobId, step: 'meeting:' + t.id });
}

async function enqueue(env, msg) {
  const e = env || globalThis.__ENV || {};
  if (e.RUNQ && typeof e.RUNQ.send === 'function') return e.RUNQ.send(msg);
  const self = String(e.SELF_URL || '');
  if (!self) throw new Error('no queue binding and no SELF_URL');
  const r = await fetch(self.replace(/\/+$/, '') + '/internal/step', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-step-key': String(e.STEP_KEY || '') },
    body: JSON.stringify(msg),
  });
  if (!r.ok) throw new Error('step call failed ' + r.status);
}

// ---------- one step ----------
export async function handleStep(env, msg) {
  const jobId = String((msg && msg.jobId) || '');
  const step = String((msg && msg.step) || '');
  if (!jobId || !step) return;
  const run = await dbGet(RUN(jobId));
  if (!run || run.status !== 'running') return; // finished or failed already: ack and drop
  await dbPut(RUN(jobId), { ...run, stage: step });
  await touch(jobId, { stage: step, status: 'running' });
  try {
    await execStep(env, run, step);
  } catch (e) {
    const prev = await dbGet(TRY(jobId, step));
    const n = Number((prev && prev.n) || 0) + 1;
    await dbPut(TRY(jobId, step), { n, at: Date.now(), err: String((e && e.message) || e).slice(0, 240) });
    if (n < 2) throw e; // the queue retries once; the second failure ends the run cleanly
    await failRun(run, e);
  }
}

async function failRun(run, e) {
  const msg = String((e && e.message) || e);
  const arabic = /[\u0600-\u06FF]/.test(msg) ? msg : ARABIC_FAIL;
  await dbPut(RUN(run.job), { ...run, status: 'error', stage: 'done', error: arabic });
  await dbPut('job:last', { job: run.job, status: 'error', at: Date.now(), error: arabic });
  await touch(run.job, { status: 'error', stage: 'done' });
}

async function execStep(env, run, step) {
  const [kind, arg] = step.split(':');
  if (kind === 'meeting') return meetingStep(env, run, arg);
  if (kind === 'split') return splitStep(env, run);
  if (kind === 'work') return workStep(env, run, arg);
  if (kind === 'review') return reviewStep(env, run, arg);
  if (kind === 'final') return finalStep(env, run);
  if (kind === 'image') return imageStep(env, run);
  if (kind === 'solo') return soloStep(env, run, arg);
  if (kind === 'piece') return pieceStep(env, run, Number(arg));
  if (kind === 'talk') return talkStep(env, run, Number(arg));
  throw new Error('unknown step ' + step);
}

// After a step lands: is the whole phase in? Only the caller that creates the phase
// row queues the next phase, so nothing is queued twice.
async function barrier(env, run, phase, keys, next) {
  const rows = await dbList(PREFIX(run.job) + phase + ':');
  const have = new Set(rows.map(r => r.id.slice((PREFIX(run.job) + phase + ':').length)));
  if (!keys.every(k => have.has(k))) return false;
  const won = await dbPutOnce(PHASE(run.job, phase), { at: Date.now() });
  if (!won) return false;
  await next();
  return true;
}

async function meetingStep(env, run, teamId) {
  const t = teamOf(teamId);
  const r = await ask(coordinator(), [
    { role: 'system', content: who(t) },
    { role: 'user', content: `موضوع الشغل: "${run.task}"\nفي جملتين بالعربي المصري: إيه أقوى حاجة تعملها في الموضوع ده، وهتاخد أنهي جزء؟` }]);
  await dbPut(STEP(run.job, 'meeting:' + t.id), { team: t.id, name: t.name, text: r.text, provider: r.by && r.by.name, at: Date.now() });
  await barrier(env, run, 'meeting', TEAMS.map(x => x.id), () => enqueue(env, { jobId: run.job, step: 'split' }));
}

async function splitStep(env, run) {
  const rows = await dbList(PREFIX(run.job) + 'meeting:');
  const strengths = {};
  for (const row of rows) {
    const key = row.id.slice((PREFIX(run.job) + 'meeting:').length);
    if (row.data && row.data.text) strengths[key] = row.data.text;
  }
  const ids = TEAMS.map(t => t.id).join(', ');
  const sp = await ask(coordinator(), [
    { role: 'system', content: 'You are the coordinator of a small AI company. Reply with JSON only.' },
    { role: 'user', content: `[SPLIT] Task: "${run.task}"\nThe teams:\n${TEAMS.map(t => `${t.id}: ${t.name} — ${t.role}`).join('\n')}\nTeam strengths:\n${TEAMS.map(t => `${t.id}: ${strengths[t.id] || ''}`).join('\n')}\nSplit the task into ${TEAMS.length} non-overlapping subtasks, one per team (owners: ${ids}). Reply ONLY with JSON: {"subtasks":[{"owner":"<team id>","title":"...","instructions":"..."}]}` }]);
  let subtasks = null;
  try {
    const parsed = JSON.parse(String(sp.text).match(/\{[\s\S]*\}/)[0]).subtasks;
    if (Array.isArray(parsed) && parsed.length) subtasks = parsed;
  } catch {}
  if (!subtasks) {
    subtasks = TEAMS.map((t, i) => ({ owner: t.id, title: `الجزء ${i + 1}`, instructions: `أنجز الجزء ${i + 1} من ${TEAMS.length} من المهمة بدور ${t.name}.` }));
  }
  const clean = TEAMS.map((t, i) => {
    const s = subtasks.find(x => x && x.owner === t.id) || subtasks[i] || {};
    return { owner: t.id, title: String(s.title || `الجزء ${i + 1}`).slice(0, 160), instructions: String(s.instructions || '').slice(0, 800) };
  });
  await dbPut(STEP(run.job, 'split'), { subtasks: clean, provider: sp.by && sp.by.name, at: Date.now() });
  for (const s of clean) await enqueue(env, { jobId: run.job, step: 'work:' + s.owner });
}

async function workStep(env, run, teamId) {
  const t = teamOf(teamId);
  const split = await dbGet(STEP(run.job, 'split'));
  const sub = ((split && split.subtasks) || []).find(s => s.owner === t.id) || { title: 'الجزء', instructions: '' };
  const mem = memoryFor(await loadMemory(), t.id);
  const steer = await steerFor(run);
  // سلمى بتدور على النت فعلاً: نتايج حقيقية بمصادرها، ولو المصدر رفض بنكمّل من غيره.
  let pack = '';
  let sources = [];
  if (t.id === 'research') {
    try {
      const rs = await research(`${run.task} ${sub.title || ''}`, { pages: 2 });
      pack = rs.pack;
      sources = rs.results.map(x => x.url).slice(0, 4);
    } catch (e) {}
  }
  const r = await ask(t.id === 'research' && gptSeat() ? gptSeat() : coordinator(), [
    { role: 'system', content: `أنت ${t.name} من ${t.team}. ${t.role}. أنجز الجزء المخصص لك فقط وأخرج المحتوى النهائي بالعربي، بجودة تسليم لصاحب شغل حقيقي، ومن غير أي كلام عن نفسك.${mem ? '\n' + mem : ''}` },
    { role: 'user', content: `[WORK] المهمة الكاملة: "${run.task}"\nجزؤك: ${sub.title}\nالتعليمات: ${sub.instructions}${pack ? `\n\nنتايج بحث حقيقية من النت (استخدمها زي ما هي، ولو مش لاقي رقم قول مش لاقي، ومتألفش):\n${pack}` : ''}${steer ? `\nتوجيه جديد من محمد أثناء الشغل (التزم بيه): ${steer}` : ''}` }]);
  await beat(t.id, 'بيشتغل على: ' + String(sub.title || run.task || '').slice(0, 80), 'work');
  const body = sources.length ? `${r.text}\n\nالمصادر:\n${sources.map(u => '• ' + u).join('\n')}` : r.text;
  await dbPut(STEP(run.job, 'work:' + t.id), { team: t.id, title: sub.title, instructions: sub.instructions, text: body, by: t.name, provider: r.by && r.by.name, at: Date.now() });
  await barrier(env, run, 'work', TEAMS.map(x => x.id), async () => {
    if (needImage(run)) await enqueue(env, { jobId: run.job, step: 'image' });
    for (const x of TEAMS) await enqueue(env, { jobId: run.job, step: 'review:' + x.id });
  });
}

// صورة حقيقية من Workers AI، بيوصفها المنسق بالإنجليزي وبعدين تتولد وتتحفظ.
async function imageStep(env, run) {
  const t = teamOf('writing');
  let prompt = '';
  try {
    const p = await ask(coordinator(), [
      { role: 'system', content: 'You turn a brief into one English text-to-image prompt. Reply with the prompt only, one line, no quotes.' },
      { role: 'user', content: `Brief: "${run.task}". Write a clean, concrete image prompt (product/brand visual, no text in the image, no logos of real companies).` }]);
    prompt = String(p.text || '').replace(/^["'\s]+|["'\s]+$/g, '').slice(0, 380);
  } catch (e) {
    prompt = 'clean product visual for: ' + String(run.task).slice(0, 200);
  }
  const g = await generateImage(env, { job: run.job, prompt });
  await dbPut(STEP(run.job, 'review:image'), { team: t.id, by: t.name, title: 'صورة للمهمة', prompt, ok: !!g.ok, model: g.model || '', why: g.why || '', at: Date.now() });
}

async function reviewStep(env, run, ownerTeamId) {
  const owner = teamOf(ownerTeamId);
  const rev = TEAMS[(TEAMS.findIndex(x => x.id === owner.id) + 1) % TEAMS.length];
  const part = await dbGet(STEP(run.job, 'work:' + owner.id));
  if (!part) throw new Error('part missing for ' + owner.id);
  const r = await ask(coordinator(), [
    { role: 'system', content: `أنت ${rev.name} من ${rev.team}. ${rev.role}. راجع باختصار وبصراحة.` },
    { role: 'user', content: `[REVIEW] المهمة: "${run.task}"\nالجزء "${part.title}" من ${part.by}:\n${part.text}\n\nاذكر المشاكل أو النواقص المحددة، أو اكتب OK.${(await steerFor(run)) ? `\nتوجيه جديد من محمد: ${await steerFor(run)}` : ''}` }]);
  await dbPut(STEP(run.job, 'review:' + owner.id), { team: owner.id, title: part.title, reviewer: rev.name, text: r.text, provider: r.by && r.by.name, at: Date.now() });
  await barrier(env, run, 'review', TEAMS.map(x => x.id), () => enqueue(env, { jobId: run.job, step: 'final' }));
}

async function finalStep(env, run) {
  const parts = [];
  const reviews = [];
  for (const t of TEAMS) {
    const p = await dbGet(STEP(run.job, 'work:' + t.id));
    if (p) parts.push(p);
    const rv = await dbGet(STEP(run.job, 'review:' + t.id));
    if (rv) reviews.push(rv);
  }
  const steerFinal = await steerFor(run);
  const fin = await ask(coordinator(), [
    { role: 'system', content: 'You are the coordinator. Merge the parts into one coherent final result, applying the reviewers\' fixes.' },
    { role: 'user', content: `[FINAL] Task: "${run.task}"\n\nParts:\n${parts.map(p => `## ${p.title} (${p.by})\n${p.text}`).join('\n\n')}\n\nReviews:\n${reviews.map(r => `- ${r.title}: ${r.text}`).join('\n')}\n\nأخرج النتيجة النهائية كاملة ومدمجة، بالعربية فقط، بدون أي عناوين إنجليزية، وبدون قسم SUMMARY، وبدون ذكر أسماء النماذج مثل Gemini، وبدون رموز ##. اكتب النتيجة مباشرة كما سيقرأها صاحب المشروع.${steerFinal ? `\nتوجيه جديد من محمد لازم يظهر في النتيجة: ${steerFinal}` : ''}` }]);
  const result = cleanResult(fin.text);
  const out = { coordinator: coordinator().name, parts, reviews, result };
  try {
    const rooms = applyRun(await loadRooms(null), out, run.task);
    await saveRooms(rooms);
    const manager = await loadManager(null);
    const privateMsgs = await loadPrivate(null);
    await saveMemory(rememberRun(await loadMemory(), out, run.task, { managerNotes: manager.notes, privateMsgs }));
  } catch (e) {
    console.log('post-run save failed:', e.message);
  }
  await dbPut(RUN(run.job), { ...run, status: 'done', stage: 'done', result, coordinator: out.coordinator, provider: fin.by && fin.by.name });
  await dbPut('job:last', { job: run.job, status: 'done', at: Date.now(), result, coordinator: out.coordinator });
  await touch(run.job, { status: 'done', stage: 'done' });
  for (const t of TEAMS) await dbPut('lastjob:' + t.id, { job: run.job, at: Date.now() });
}

async function soloStep(env, run, memberId) {
  const p = ID[memberId] || ID.research;
  const wantsWeb = p.id === 'research';
  let pack = '';
  let sources = [];
  if (wantsWeb) {
    try {
      const rs = await research(run.task, { pages: 2 });
      pack = rs.pack;
      sources = rs.results.map(x => x.url).slice(0, 4);
    } catch (e) {}
  }
  const r = await ask(wantsWeb && gptSeat() ? gptSeat() : coordinator(), [
    { role: 'system', content: `أنت ${p.name}، ${p.role} في شركة صغيرة. شغلك بالتحديد: ${(p.takes || []).join('، ')}. بتتكلم مصري طبيعي مع محمد، وممنوع تقول إنك نموذج أو AI أو تتكلم عن نفسك كفريق.` },
    { role: 'user', content: `المهمة: "${run.task}"\n` + (pack ? `دي نتايج بحث حقيقية من النت، استخدمها زي ما هي ومتألفش أرقام من عندك:\n${pack}\n\nاكتب الإجابة بالعربي، واذكر اسم المصدر أو اللينك جوه الكلام.` : 'أنجزها من ناحيتك أنت بس، بالعربي، من غير مقدمات ومن غير كلام عن نفسك.') },
  ]);
  let text = cleanResult(r.text);
  if (sources.length) text += '\n\nالمصادر:\n' + sources.map(u => '• ' + u).join('\n');
  await dbPut(STEP(run.job, 'work:' + p.id), { team: p.id, title: String(run.task || '').slice(0, 80), text, by: p.name, provider: (r.by && r.by.name) || '', at: Date.now() });
  await dbPut(RUN(run.job), { ...run, status: 'done', stage: 'done', result: text, provider: r.by && r.by.name, owner: p.id });
  await dbPut('job:last', { job: run.job, status: 'done', at: Date.now(), result: text });
  await dbPut('lastjob:' + p.id, { job: run.job, at: Date.now() });
  await touch(run.job, { status: 'done', stage: 'done' });
}

// ---------- what the page polls ----------
export async function runProgress(jobId) {
  const job = String(jobId || '');
  const run = job ? await dbGet(RUN(job)) : null;
  if (!run) {
    const last = await dbGet('job:last');
    if (last && (!job || last.job === job)) {
      const o = { job: last.job || '', stage: 'done', status: last.status || 'running' };
      if (last.status === 'done') o.result = last.result || '';
      if (last.status === 'error') o.error = last.error || ARABIC_FAIL;
      return o;
    }
    return { job: '', stage: '', status: 'running' };
  }
  const rows = await dbList(PREFIX(run.job));
  const map = {};
  for (const r of rows) map[r.id.slice(PREFIX(run.job).length)] = r.data;
  const events = [];
  for (const t of TEAMS) { const s = map['meeting:' + t.id]; if (s) events.push({ stage: 'meeting', who: t.name, msg: s.text }); }
  const sp = map.split;
  if (sp && Array.isArray(sp.subtasks)) for (const s of sp.subtasks) events.push({ stage: 'split', who: 'المنسق', msg: `${teamOf(s.owner).name}: ${s.title} — ${s.instructions}` });
  for (const t of TEAMS) { const s = map['work:' + t.id]; if (s) events.push({ stage: 'work', who: s.by, msg: 'أنجز: ' + s.title }); }
  for (const t of TEAMS) { const s = map['review:' + t.id]; if (s) events.push({ stage: 'review', who: s.reviewer, msg: `مراجعة "${s.title}": ${s.text}` }); }
  const im = map['review:image'];
  if (im) events.push({ stage: 'image', who: im.by, msg: im.ok ? 'عمل صورة للمهمة' : 'مش قادر يعمل صورة: ' + (im.why || '') });
  const out = { job: run.job, stage: run.stage || '', status: run.status || 'running', events };
  if (im) out.image = { ok: !!im.ok, why: im.why || '', model: im.model || '' };
  if (run.status === 'done') out.result = run.result || '';
  if (run.status === 'error') out.error = run.error || ARABIC_FAIL;
  return out;
}

// بند من بنود المشروع: العضو بينفذه، بيطلع ملف، بيعلن في الشات، وبعدها بيكمل على طول
async function pieceStep(env, run, n) {
  const pieces = run.pieces || [];
  const item = pieces[n - 1];
  if (!item) return;
  const out = await work.piece(env, {
    projectId: run.projectId, job: run.job, task: run.task, item,
    kind: run.kind || '', brief: run.brief || '',
    files: (pieces || []).map(x => x.file).filter(Boolean),
  });
  await touch(run.job, { stage: 'piece:' + n, status: 'running' });
  if (pieces[n]) {
    await dbPut(RUN(run.job), { ...run, stage: 'piece:' + (n + 1) });
    await enqueue(env, { jobId: run.job, step: 'piece:' + (n + 1) });
  } else {
    await dbPut(RUN(run.job), { ...run, status: 'done', stage: 'done' });
    await touch(run.job, { status: 'done', stage: 'done' });
    if (run.projectId) { try { await work.close(run.projectId); } catch (e) {} }
  }
  return out;
}

// النقاش قبل التنفيذ: كل دور عضو في خطوة لوحده، وبعد آخر دور يبدأ التنفيذ
async function talkStep(env, run, n) {
  const order = ['instinct', 'mohamed', 'zylaro'];
  const who = order[n - 1];
  if (!who) return;
  await work.discussOne(run.projectId, who, run.pieces || []);
  await touch(run.job, { stage: 'talk:' + n, status: 'running' });
  const next = order[n] ? 'talk:' + (n + 1) : 'piece:1';
  await dbPut(RUN(run.job), { ...run, stage: next });
  await enqueue(env, { jobId: run.job, step: next });
}
