// سحب موقع من لينك: بنجيب الصفحة وملفاتها الظاهرة (CSS/JS/صور)، وبنخزنها كموقع
// المشروع على /s/<المشروع>/، وبعدها الأعضاء بيطوّروا عليه وينشروا النسخة الجديدة.
import * as build from './build.js';

const MAX_ASSETS = 14;
const MAX_TEXT = 900000;
const MAX_IMAGE = 500000;
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const isImage = (p) => /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(String(p || ''));
const isText = (p) => /\.(css|js|json|txt|svg)$/i.test(String(p || '')) || /\.(woff2?|ttf)$/i.test(String(p || ''));

function b64(u8) {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) s += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  return btoa(s);
}

async function grab(url) {
  try {
    const r = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8', 'accept-language': 'ar,en;q=0.8' },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return { ok: false, why: 'HTTP ' + r.status };
    const ct = String(r.headers.get('content-type') || '');
    const buf = new Uint8Array(await r.arrayBuffer());
    const img = /^image\//i.test(ct) && !/svg/i.test(ct);
    if (buf.byteLength > (img ? MAX_IMAGE : MAX_TEXT)) return { ok: false, why: 'الملف كبير' };
    return { ok: true, ct, img, buf, body: img ? '' : new TextDecoder().decode(buf) };
  } catch (e) { return { ok: false, why: String((e && e.message) || e).slice(0, 80) }; }
}

const stemOf = (path) => ('p' + String(path || '').replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^_+/, '')).slice(-46);

export async function pull(pid, link) {
  let base;
  try { base = new URL(String(link || '').trim()); } catch (e) { return { ok: false, why: 'اللينك مش سليم.' }; }
  if (!/^https?:$/.test(base.protocol)) return { ok: false, why: 'لازم لينك http أو https.' };
  const page = await grab(base.href);
  if (!page.ok) return { ok: false, why: 'مقدرتش أجيب الصفحة: ' + page.why };
  let html = page.body;
  const found = [];
  const re = /(?:href|src)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html)) && found.length < MAX_ASSETS) {
    const raw = String(m[1] || '').trim();
    if (!raw || /^(data:|mailto:|tel:|#|javascript:|\/\/)/i.test(raw)) continue;
    let u;
    try { u = new URL(raw, base.href); } catch (e) { continue; }
    if (u.origin !== base.origin) continue;
    if (!isImage(u.pathname) && !isText(u.pathname)) continue;
    if (found.some(x => x.href === u.href)) continue;
    found.push(u);
  }
  let files = 0;
  const pulled = [];
  for (const u of found) {
    const got = await grab(u.href);
    if (!got.ok) continue;
    const ext = (u.pathname.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
    const name = stemOf(u.pathname) + (ext || '.bin');
    if (got.img) await build.putImage(pid, { name, b64: b64(got.buf), mime: got.ct.split(';')[0].trim() || 'image/png', by: 'استيراد' });
    else await build.put(pid, { name, body: got.body, by: 'استيراد' });
    html = html.split(u.href).join(name);
    if (u.pathname !== '/') html = html.split(u.pathname).join(name);
    pulled.push(name);
    files++;
  }
  await build.put(pid, { name: 'index.html', body: html, by: 'استيراد' });
  const title = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim().slice(0, 120);
  return { ok: true, url: build.siteUrl(pid), files: files + 1, title, assets: pulled };
}
