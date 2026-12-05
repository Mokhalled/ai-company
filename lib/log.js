// Run log: what the team actually did, kept in a signed cookie so it survives
// across serverless instances. Capped to the most recent entries.
import { sign, unsign, cookies } from './auth.js';

const MAX = 20;
const T = { timeZone: 'Africa/Cairo' };

const stamp = (d = new Date()) => ({
  date: d.toLocaleDateString('en-CA', T),            // YYYY-MM-DD
  time: d.toLocaleTimeString('en-GB', { ...T, hour: '2-digit', minute: '2-digit' }),
});

const clip = (s, n = 90) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

export function readLog(req) {
  const raw = cookies(req).log || '';
  const i = raw.lastIndexOf('.');
  if (i < 0) return [];
  const body = raw.slice(0, i), sig = raw.slice(i + 1);
  if (unsign(body) !== sig) return [];
  try {
    const arr = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return Array.isArray(arr) ? arr.filter(e => e && e.date && e.text) : [];
  } catch { return []; }
}

export function appendLog(req, entries) {
  const all = readLog(req).concat(entries).slice(-MAX);
  const body = Buffer.from(JSON.stringify(all), 'utf8').toString('base64url');
  return `log=${body}.${sign(body)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`;
}

// One run -> the lines the report page shows.
export function entriesForRun(out, task) {
  const { date, time } = stamp();
  const e = [];
  e.push({ date, time, who: out.coordinator || 'المنسق', text: 'وزّع المهام: ' + clip(task, 70) });
  for (const p of out.parts || []) e.push({ date, time, who: p.by || '', text: 'نفّذ: ' + clip(p.title, 70) });
  for (const r of out.reviews || []) e.push({ date, time, who: r.reviewer || '', text: 'راجع: ' + clip(r.title, 70) });
  return e;
}
