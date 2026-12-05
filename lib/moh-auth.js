// كلمة سر محمد: بتتخزن متشفّرة (PBKDF2-SHA256 + ملح عشوائي) في نفس المخزن،
// ومش بتتخزن ولا في سر Worker ولا نص صريح. الرابط اللي بيحددها بيشتغل مرة واحدة وبيخلص.
import { dbGet, dbPut } from './store.js';

const ITER = 20000; // مضبوطة عشان تفضل جوه حد الـ CPU المجاني
const enc = new TextEncoder();
const b64 = (u8) => btoa(String.fromCharCode.apply(null, new Uint8Array(u8)));
const unb64 = (s) => Uint8Array.from(atob(String(s)), c => c.charCodeAt(0));

async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, key, 256);
  return b64(bits);
}

export async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(String(s)));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function setPassword(pw, id = 'mohamed') {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(pw, salt, ITER);
  const row = { algo: 'pbkdf2-sha256', iter: ITER, salt: b64(salt), hash, at: Date.now() };
  await dbPut(id + ':auth', row);
  return row;
}

export const authRow = (id = 'mohamed') => dbGet(id + ':auth');

export async function checkPassword(pw, row) {
  if (!row || !row.hash) return false;
  const got = await derive(pw, unb64(row.salt), Number(row.iter) || ITER);
  if (got.length !== String(row.hash).length) return false;
  let d = 0;
  for (let i = 0; i < got.length; i++) d |= got.charCodeAt(i) ^ String(row.hash).charCodeAt(i);
  return d === 0;
}

// كوكي الجلسة مشتق من التشفير نفسه، فلو الباسورد اتغير الكوكي القديم يبطل لوحده.
export const cookieFor = (row, id = 'mohamed') => sha256Hex('cookie:' + id + ':' + String((row && row.hash) || ''));

// ---------- رابط الإعداد (مرة واحدة) ----------
export async function openSetup(days = 5) {
  const raw = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
  const row = { hash: await sha256Hex(raw), exp: Date.now() + days * 86400000, used: false, at: Date.now() };
  await dbPut('setup:mohamed', row);
  return { token: raw, exp: row.exp };
}

export async function readSetup(token) {
  const row = await dbGet('setup:mohamed');
  if (!row || row.used) return { ok: false, why: 'الرابط ده استخدم قبل كده. اطلب رابط جديد.' };
  if (Number(row.exp) < Date.now()) return { ok: false, why: 'الرابط ده انتهت صلاحيته. اطلب رابط جديد.' };
  const h = await sha256Hex(String(token || ''));
  if (h !== row.hash) return { ok: false, why: 'الرابط مش صح.' };
  return { ok: true, row };
}

export async function burnSetup(row) {
  await dbPut('setup:mohamed', { ...(row || {}), used: true, usedAt: Date.now() });
}
