// المواقع اللي الفريق بيبنيها: كل بند بيتحوّل ملف حقيقي، والملف بيتنشر هنا على طول
// على /s/<رقم المشروع>/، فالعضو نفسه هو اللي بينشر من غير أي حد في النص.
import { dbGet, dbPut } from './store.js';

const SITE = (pid) => 'site:' + String(pid || '');
export const siteUrl = (pid) => '/s/' + encodeURIComponent(String(pid || '')) + '/';
export const fileUrl = (pid, name) => siteUrl(pid) + encodeURIComponent(String(name || 'index.html'));

const cleanName = (n) => {
  const s = String(n || 'index.html').toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return /\.(html|css|js)$/.test(s) ? s.slice(0, 40) : (s.replace(/\.+$/, '') || 'index') + '.html';
};
const typeOf = (n) => /\.css$/.test(n) ? 'text/css; charset=utf-8' : /\.js$/.test(n) ? 'application/javascript; charset=utf-8' : 'text/html; charset=utf-8';

export async function get(pid) {
  const r = await dbGet(SITE(pid));
  return (r && r.files) ? r : { pid: String(pid || ''), files: {}, at: 0 };
}

export async function put(pid, { name, body, by = '', piece = 0 }) {
  const s = await get(pid);
  const nm = cleanName(name);
  s.files[nm] = { name: nm, body: String(body || '').slice(0, 300000), type: typeOf(nm), at: Date.now(), by, piece };
  s.pid = String(pid || '');
  s.at = Date.now();
  await dbPut(SITE(pid), s);
  return { name: nm, url: fileUrl(pid, nm) };
}

// صورة جاية من بره (Workers AI): بتتخزن كملف بايناري في نفس الموقع
export async function putImage(pid, { name, b64, mime = 'image/png', by = '', provider = '', model = '' }) {
  const s = await get(pid);
  const nm = cleanName(name || 'logo.png').replace(/\.html$/, '.png');
  s.files[nm] = { name: nm, bin: true, b64: String(b64 || '').slice(0, 2600000), type: mime, at: Date.now(), by, provider, model };
  s.pid = String(pid || '');
  s.at = Date.now();
  await dbPut(SITE(pid), s);
  return { name: nm, url: fileUrl(pid, nm) };
}

export function bytes(f) {
  try {
    const bin = atob(String(f.b64 || ''));
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  } catch (e) { return null; }
}

export async function serve(pid, name) {
  const s = await get(pid);
  const nm = cleanName(name || 'index.html');
  return s.files[nm] || (nm === 'index.html' ? (s.files['index.html'] || null) : null);
}

export const summary = (s) => {
  const names = Object.keys((s && s.files) || {});
  return { pid: (s && s.pid) || '', has: names.includes('index.html'), url: siteUrl(s && s.pid), files: names, at: (s && s.at) || 0 };
};
