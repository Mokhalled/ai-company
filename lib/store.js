// State store: one small Postgres table in Supabase, reached over its REST API.
// The service key is server-side only (Netlify environment), never in a page.
// Every call fails soft: if the database is unreachable the pages keep working
// on the signed cookies, which stay the fallback path.
import { envv } from './envs.js';

const base = () => String(envv('SUPABASE_URL', '') || '').replace(/\/+$/, '');
const key = () => String(envv('SUPABASE_SERVICE_KEY', '') || '');

export const dbOn = () => !!(base() && key());

async function call(path, init = {}) {
  const r = await fetch(base() + '/rest/v1/' + path, {
    ...init,
    headers: {
      apikey: key(),
      authorization: 'Bearer ' + key(),
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('db ' + r.status + ' ' + (await r.text()).slice(0, 120));
  return r;
}

export async function dbGet(id) {
  if (!dbOn()) return null;
  try {
    const r = await call('app_state?id=eq.' + encodeURIComponent(id) + '&select=data', { method: 'GET' });
    const rows = await r.json();
    return rows && rows[0] ? rows[0].data : null;
  } catch (e) {
    console.log('db get failed:', e.message);
    return null;
  }
}

export async function dbPut(id, data) {
  if (!dbOn()) return false;
  try {
    await call('app_state', {
      method: 'POST',
      headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ id, data, updated_at: new Date().toISOString() }),
    });
    return true;
  } catch (e) {
    console.log('db put failed:', e.message);
    return false;
  }
}

// Insert only if the row does not exist yet: returns true for the one caller that
// actually created it. Used as the phase barrier so a step is never queued twice.
export async function dbPutOnce(id, data) {
  if (!dbOn()) return false;
  try {
    const r = await call('app_state?select=id', {
      method: 'POST',
      headers: { prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ id, data, updated_at: new Date().toISOString() }),
    });
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) && rows.length > 0;
  } catch (e) {
    console.log('db putOnce failed:', e.message);
    return false;
  }
}

// Every row whose id starts with the prefix (one run's steps, in one read).
export async function dbList(prefix) {
  if (!dbOn()) return [];
  try {
    const r = await call('app_state?id=like.' + encodeURIComponent(prefix) + '*&select=id,data', { method: 'GET' });
    const rows = await r.json();
    return Array.isArray(rows) ? rows : [];
  } catch (e) {
    console.log('db list failed:', e.message);
    return [];
  }
}
