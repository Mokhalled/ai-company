// A run is started by /api/run and executed by a background function, so a slow
// free model can never hit the request time limit. The job is a signed token:
// the background function refuses anything it did not sign itself.
import crypto from 'node:crypto';
import { envv } from './envs.js';

const PW = String(envv('APP_PASSWORD', '') || '');
const secret = () => crypto.createHash('sha256').update('ai-company-job:' + PW).digest();

export function signJob(obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url').slice(0, 32);
  return body + '.' + sig;
}

export function verifyJob(token) {
  const s = String(token || '');
  const i = s.lastIndexOf('.');
  if (i < 1) return null;
  const body = s.slice(0, i), sig = s.slice(i + 1);
  const want = crypto.createHmac('sha256', secret()).update(body).digest('base64url').slice(0, 32);
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const job = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!job || !job.j || !job.t) return null;
    if (Number(job.e) && Date.now() > Number(job.e)) return null;
    return job;
  } catch { return null; }
}

export const newJobId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
