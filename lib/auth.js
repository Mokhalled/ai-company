// Gate: one shared password, a signed cookie, and a per-day run cap that survives
// across serverless instances by riding in a signed cookie.
import crypto from 'node:crypto';
import { envv } from './envs.js';

const PW = String(envv('APP_PASSWORD', '') || '');
export const CAP = Number(envv('DAILY_RUN_CAP', 30) || 30);
export const gateOn = !!PW;

const secret = () => crypto.createHash('sha256').update('ai-company-gate:' + PW).digest();
const hmac = (s) => crypto.createHmac('sha256', secret()).update(s).digest('hex').slice(0, 32);
export const sign = (s) => hmac('log:' + s);
export const unsign = (body) => hmac('log:' + body);
export const day = () => new Date().toISOString().slice(0, 10);

export const authToken = () => (PW ? hmac('auth') : '');

// Works with both a Node request (Vercel, local server) and a web Request (Netlify functions).
const cookieHeader = (req) => {
  const h = req && req.headers;
  if (!h) return '';
  if (typeof h.cookie === 'string') return h.cookie;
  return typeof h.get === 'function' ? (h.get('cookie') || '') : '';
};

export function cookies(req) {
  const out = {};
  for (const part of cookieHeader(req).split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

export function isAuthed(req) {
  if (!PW) return true;
  const got = cookies(req).ac || '';
  const want = authToken();
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export function runsToday(req) {
  const raw = cookies(req).runs || '';
  const [d, n, sig] = raw.split('.');
  if (d !== day() || !n || sig !== hmac('runs:' + d + ':' + n)) return 0;
  return Number(n) || 0;
}

// Returns the Set-Cookie value that records today's run count.
export function bumpRunsCookie(req) {
  const n = runsToday(req) + 1;
  const d = day();
  return `runs=${d}.${n}.${hmac('runs:' + d + ':' + n)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`;
}

export const authCookie = () => `ac=${authToken()}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`;
export const checkPassword = (pw) => !!PW && pw === PW;

// The daily run cap has to hold across every host that serves the app, so the count
// lives in the shared store (one row per run, keyed by day), not only in a cookie
// that a browser would keep per host. Falls back to the cookie when the store is off.
import { dbList, dbPutOnce } from './store.js';
export const runsUsed = async (req) => {
  const rows = await dbList('runlog:' + day() + ':');
  const cookieCount = runsToday(req);
  return Math.max(rows.length, cookieCount);
};
export const recordRun = async (req, jobId) => {
  await dbPutOnce('runlog:' + day() + ':' + jobId, { at: Date.now() });
};
