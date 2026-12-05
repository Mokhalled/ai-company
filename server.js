import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dir = path.dirname(fileURLToPath(import.meta.url));
// load .env (no dependency)
try { for (const l of fs.readFileSync(path.join(__dir, '.env'), 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch {}

// ---------- providers (all OpenAI-compatible, free tiers only) ----------
const E = process.env;
const DEFS = [
  { id: 'gemini', name: 'Gemini', key: E.GEMINI_API_KEY, url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: E.GEMINI_MODEL || 'gemini-2.0-flash' },
  { id: 'groq', name: 'Groq Llama', key: E.GROQ_API_KEY, url: 'https://api.groq.com/openai/v1/chat/completions', model: E.GROQ_MODEL || 'llama-3.3-70b-versatile' },
  { id: 'cerebras', name: 'Cerebras Llama', key: E.CEREBRAS_API_KEY, url: 'https://api.cerebras.ai/v1/chat/completions', model: E.CEREBRAS_MODEL || 'llama-3.3-70b' },
  { id: 'openrouter', name: 'OpenRouter Free', key: E.OPENROUTER_API_KEY, url: 'https://openrouter.ai/api/v1/chat/completions', model: E.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free' },
];
let providers = DEFS.filter(p => p.key);
const DEMO = providers.length === 0;
if (DEMO) providers = ['A', 'B', 'C'].map(x => ({ id: 'demo' + x, name: 'Demo-' + x, demo: true }));
const exhausted = new Map(); // id -> day string when it hit its cap
const today = () => new Date().toISOString().slice(0, 10);
const isOut = p => exhausted.get(p.id) === today();

async function callOne(p, messages) {
  if (p.demo) return demo(p, messages);
  try { return await once(p, messages); }
  catch (e) {
    if (e.cap) throw e;
    // transient 5xx or network blip: one retry before falling over to the next provider
    await new Promise(r => setTimeout(r, 1500));
    return once(p, messages);
  }
}
async function once(p, messages) {
  const r = await fetch(p.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.key },
    body: JSON.stringify({ model: p.model, messages, temperature: 0.5, max_tokens: 1500 }),
    signal: AbortSignal.timeout(60000),
  });
  if (r.status === 429 || r.status === 402 || r.status === 403) { const e = new Error('cap ' + r.status); e.cap = true; throw e; }
  if (!r.ok) throw new Error(p.id + ' HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  return j.choices?.[0]?.message?.content?.trim() || '';
}
// call preferred provider, fall back to the others when capped or failing
async function ask(pref, messages, log) {
  const order = [pref, ...providers.filter(p => p !== pref)].filter(p => !isOut(p));
  if (!order.length) throw new Error('All free providers hit their daily limit. Try again tomorrow or add another free key.');
  for (const p of order) {
    try { return { text: await callOne(p, messages), by: p }; }
    catch (e) {
      if (e.cap) { exhausted.set(p.id, today()); log(`⚠ ${p.name} hit its daily/rate cap, switching to another provider`); }
      else log(`⚠ ${p.name} failed (${e.message.slice(0, 80)}), trying another`);
    }
  }
  throw new Error('No provider could answer.');
}

// ---------- offline demo so the app runs with zero keys ----------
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

// ---------- the company pipeline ----------
const jobs = new Map();
async function runJob(job) {
  const log = m => job.events.push({ t: Date.now(), stage: job.stage, msg: m });
  const say = (who, msg) => job.events.push({ t: Date.now(), stage: job.stage, who, msg });
  try {
    const coord = providers.find(p => !isOut(p)) || providers[0];
    job.coordinator = coord.name;
    job.team = providers.map(p => ({ id: p.id, name: p.name }));
    const task = job.task;
    // 1. meeting
    job.stage = 'meeting';
    log(`Coordinator: ${coord.name}. Team: ${providers.map(p => p.name).join(', ')}`);
    const strengths = {};
    await Promise.all(providers.map(async p => {
      const r = await ask(p, [
        { role: 'system', content: `You are ${p.name}, an employee in a small AI company. Be brief.` },
        { role: 'user', content: `[MEETING] Task: "${task}"\nIn 2 sentences, say what you are strongest at for this task and which part you would take.` }], log);
      strengths[p.id] = r.text; say(p.name, r.text);
    }));
    // 2. split by coordinator
    job.stage = 'split';
    const ids = providers.map(p => p.id).join(', ');
    const sp = await ask(coord, [
      { role: 'system', content: 'You are the coordinator of a small AI company. Reply with JSON only.' },
      { role: 'user', content: `[SPLIT] Task: "${task}"\nTeam strengths:\n${providers.map(p => `${p.id}: ${strengths[p.id]}`).join('\n')}\nSplit the task into ${providers.length} non-overlapping subtasks, one per owner (owners: ${ids}). Reply ONLY with JSON: {"subtasks":[{"owner":"<id>","title":"...","instructions":"..."}]}` }], log);
    let subtasks;
    try { subtasks = JSON.parse(sp.text.match(/\{[\s\S]*\}/)[0]).subtasks; if (!Array.isArray(subtasks) || !subtasks.length) throw 0; }
    catch { log('Coordinator split was not valid JSON, using an even split'); subtasks = providers.map((p, i) => ({ owner: p.id, title: `Part ${i + 1}`, instructions: `Handle part ${i + 1} of ${providers.length} of the task.` })); }
    subtasks.forEach(s => say(coord.name, `${s.owner}: ${s.title} — ${s.instructions}`));
    // 3. work
    job.stage = 'work';
    const parts = await Promise.all(subtasks.map(async s => {
      const p = providers.find(x => x.id === s.owner) || coord;
      const r = await ask(p, [
        { role: 'system', content: `You are ${p.name}. Do only your assigned part and output the finished content.` },
        { role: 'user', content: `[WORK] Overall task: "${task}"\nYour part: ${s.title}\nInstructions: ${s.instructions}` }], log);
      say(r.by.name, `Finished: ${s.title}`);
      return { ...s, by: r.by.name, text: r.text };
    }));
    job.parts = parts;
    // 4. review (each part is reviewed by a different member)
    job.stage = 'review';
    const reviews = await Promise.all(parts.map(async (pt, i) => {
      const rev = providers[(providers.findIndex(x => x.id === pt.owner) + 1) % providers.length];
      const r = await ask(rev, [
        { role: 'system', content: `You are ${rev.name}, a careful reviewer. Be concise.` },
        { role: 'user', content: `[REVIEW] Task: "${task}"\nPart "${pt.title}" by ${pt.by}:\n${pt.text}\n\nList concrete problems or missing pieces, or say OK.` }], log);
      say(r.by.name, `Review of "${pt.title}": ${r.text}`);
      return { title: pt.title, reviewer: r.by.name, text: r.text };
    }));
    job.reviews = reviews;
    // 5. final by coordinator
    job.stage = 'final';
    const fin = await ask(coord, [
      { role: 'system', content: 'You are the coordinator. Merge the parts into one coherent final result, applying the reviewers\' fixes.' },
      { role: 'user', content: `[FINAL] Task: "${task}"\n\nParts:\n${parts.map(p => `## ${p.title} (${p.by})\n${p.text}`).join('\n\n')}\n\nReviews:\n${reviews.map(r => `- ${r.title}: ${r.text}`).join('\n')}\n\nWrite: FINAL RESULT (complete, merged), then a heading SUMMARY with 3-5 bullets of what was done and who did what.` }], log);
    job.result = fin.text;
    job.stage = 'done'; job.status = 'done'; log('Done');
  } catch (e) { job.status = 'error'; job.error = e.message; job.stage = 'error'; log('Error: ' + e.message); }
}

// ---------- gate + daily cap ----------
// APP_PASSWORD unset = no gate (local dev). Set it in production.
const APP_PW = process.env.APP_PASSWORD || '';
const DAILY_CAP = Number(process.env.DAILY_RUN_CAP || 30);
const TOKEN = APP_PW ? crypto.createHash('sha256').update('ai-company-gate:' + APP_PW).digest('hex') : '';
const runsByDay = new Map();
const dayKey = () => new Date().toISOString().slice(0, 10);
const runsToday = () => runsByDay.get(dayKey()) || 0;
function authed(req) {
  if (!APP_PW) return true;
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)ac=([a-f0-9]{64})/);
  if (!m || m[1].length !== TOKEN.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(m[1]), Buffer.from(TOKEN)); } catch { return false; }
}
const loginPage = (msg = '') => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>AI Company - sign in</title>
<style>body{font-family:system-ui;max-width:360px;margin:15vh auto;padding:0 16px}input,button{width:100%;padding:10px;font:inherit;margin-top:8px;box-sizing:border-box}.e{color:#b00}</style>
<h2>AI Company</h2><p>This one is private. Enter the password.</p>
<form method=post action=/login><input type=password name=password placeholder=Password autofocus required><button>Sign in</button></form>
${msg ? `<p class=e>${msg}</p>` : ''}`;

// ---------- http ----------
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type + '; charset=utf-8' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST' && u.pathname === '/login') {
    let b = ''; for await (const c of req) { b += c; if (b.length > 2000) break; }
    const pw = new URLSearchParams(b).get('password') || '';
    if (APP_PW && pw === APP_PW) { res.writeHead(303, { 'set-cookie': `ac=${TOKEN}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`, location: '/' }); return res.end(); }
    return send(res, 401, loginPage('Wrong password.'), 'text/html');
  }
  if (!authed(req)) {
    if (u.pathname.startsWith('/api/')) return send(res, 401, { error: 'locked' });
    return send(res, 200, loginPage(), 'text/html');
  }
  if (req.method === 'GET' && u.pathname === '/api/status') return send(res, 200, { demo: DEMO, runsToday: runsToday(), dailyCap: DAILY_CAP, providers: providers.map(p => ({ id: p.id, name: p.name, exhausted: isOut(p) })) });
  if (req.method === 'POST' && u.pathname === '/api/run') {
    let b = ''; for await (const c of req) { b += c; if (b.length > 20000) break; }
    let task; try { task = String(JSON.parse(b).task || '').trim(); } catch {}
    if (!task) return send(res, 400, { error: 'task required' });
    if (runsToday() >= DAILY_CAP) return send(res, 429, { error: `Daily limit reached (${DAILY_CAP} runs a day). Try again tomorrow.` });
    runsByDay.set(dayKey(), runsToday() + 1);
    if (jobs.size > 50) jobs.delete(jobs.keys().next().value);
    const id = Math.random().toString(36).slice(2, 10);
    const job = { id, task: task.slice(0, 2000), status: 'running', stage: 'start', events: [] };
    jobs.set(id, job); runJob(job);
    return send(res, 200, { id });
  }
  if (req.method === 'GET' && u.pathname.startsWith('/api/job/')) { const j = jobs.get(u.pathname.split('/').pop()); return j ? send(res, 200, j) : send(res, 404, { error: 'not found' }); }
  if (req.method === 'GET') return send(res, 200, fs.readFileSync(path.join(__dir, 'public/index.html'), 'utf8'), 'text/html');
  send(res, 404, { error: 'not found' });
}).listen(E.PORT || 3000, () => console.log('AI company on :' + (E.PORT || 3000) + (DEMO ? ' (DEMO mode, no keys)' : ' providers: ' + providers.map(p => p.id))));
