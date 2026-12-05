// بحث حقيقي على النت من غير مفتاح ولا كارت: DuckDuckGo (html ثم lite)، وويكيبيديا كخطة بديلة.
// لو مصدر رفض، بنروح للي بعده بدل ما المهمة تفشل.
const UA = 'Mozilla/5.0 (compatible; ai-company/1.0; +https://app.ai-company-mk.workers.dev)';
const strip = (s) => String(s || '')
  .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ').trim();

const unbing = (u) => {
  try {
    const m = String(u).match(/[?&]u=a1([A-Za-z0-9_\-]+)/);
    if (!m) return u;
    let b = m[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    const dec = atob(b);
    return /^https?:/i.test(dec) ? dec : u;
  } catch (e) { return u; }
};

const cleanUrl = (h) => {
  let u = String(h || '');
  const m = u.match(/[?&]uddg=([^&]+)/);
  if (m) { try { u = decodeURIComponent(m[1]); } catch (e) {} }
  if (u.startsWith('//')) u = 'https:' + u;
  return u.replace(/^https?:\/\/(www\.)?duckduckgo\.com\/l\/\?uddg=/, '');
};

async function ddgHtml(q) {
  const r = await fetch('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q), { headers: { 'user-agent': UA, 'accept-language': 'ar,en;q=0.8' } });
  if (!r.ok) throw new Error('ddg html ' + r.status);
  const html = await r.text();
  const out = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/gi;
  let m;
  while ((m = re.exec(html)) && out.length < 6) {
    const url = cleanUrl(m[1]);
    if (!/^https?:/i.test(url)) continue;
    out.push({ title: strip(m[2]).slice(0, 140), url, snippet: strip(m[3] || '').slice(0, 300) });
  }
  if (!out.length) throw new Error('ddg html empty');
  return out;
}

async function ddgLite(q) {
  const r = await fetch('https://lite.duckduckgo.com/lite/?q=' + encodeURIComponent(q), { headers: { 'user-agent': UA, 'accept-language': 'ar,en;q=0.8' } });
  if (!r.ok) throw new Error('ddg lite ' + r.status);
  const html = await r.text();
  const links = [...html.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  const out = [];
  for (const l of links) {
    const url = cleanUrl(l[1]);
    if (/duckduckgo\.com/.test(url)) continue;
    out.push({ title: strip(l[2]).slice(0, 140), url, snippet: '' });
    if (out.length >= 6) break;
  }
  if (!out.length) throw new Error('ddg lite empty');
  return out;
}

async function bing(q) {
  const r = await fetch('https://www.bing.com/search?q=' + encodeURIComponent(q) + '&setlang=ar', { headers: { 'user-agent': UA, 'accept-language': 'ar,en;q=0.8' } });
  if (!r.ok) throw new Error('bing ' + r.status);
  const html = await r.text();
  const out = [];
  const re = /<li class="b_algo"[\s\S]*?<h2>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<p[^>]*>([\s\S]*?)<\/p>)?/gi;
  let m;
  while ((m = re.exec(html)) && out.length < 6) {
    const url = unbing(m[1].replace(/&amp;/g, '&'));
    if (!/^https?:/i.test(url) || /bing\.com\/ck\//.test(url)) continue;
    out.push({ title: strip(m[2]).slice(0, 140), url, snippet: strip(m[3] || '').slice(0, 300) });
  }
  if (!out.length) throw new Error('bing empty');
  return out;
}

async function yep(q) {
  const r = await fetch('https://api.yep.com/fs/2/search?client=web&gl=EG&limit=10&no_correct=false&q=' + encodeURIComponent(q) + '&safeSearch=off&type=web', { headers: { 'user-agent': UA, accept: 'application/json' } });
  if (!r.ok) throw new Error('yep ' + r.status);
  const txt = await r.text();
  const j = JSON.parse(txt.slice(txt.indexOf('{') < 0 ? 0 : txt.indexOf('[') >= 0 && txt.indexOf('[') < txt.indexOf('{') ? txt.indexOf('[') : txt.indexOf('{')));
  const list = Array.isArray(j) ? j : (j.results || []);
  const flat = [];
  for (const g of list) for (const it of (g.results || [g])) flat.push(it);
  const out = flat.filter(x => x && x.url).slice(0, 6).map(x => ({ title: strip(x.title || x.name || '').slice(0, 140), url: x.url, snippet: strip(x.snippet || x.description || '').slice(0, 300) }));
  if (!out.length) throw new Error('yep empty');
  return out;
}

async function searx(q) {
  const hosts = ['https://searx.be', 'https://searx.tiekoetter.com', 'https://search.inetol.net'];
  let last = '';
  for (const h of hosts) {
    try {
      const r = await fetch(h + '/search?format=json&q=' + encodeURIComponent(q), { headers: { 'user-agent': UA, accept: 'application/json' } });
      if (!r.ok) { last = 'searx ' + r.status; continue; }
      const j = await r.json();
      const out = (j.results || []).slice(0, 6).map(x => ({ title: strip(x.title).slice(0, 140), url: x.url, snippet: strip(x.content || '').slice(0, 300) }));
      if (out.length) return out;
      last = 'searx empty';
    } catch (e) { last = String(e.message || e).slice(0, 80); }
  }
  throw new Error(last || 'searx failed');
}

async function rssFeed(url, label) {
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(label + ' ' + r.status);
  const xml = await r.text();
  const out = [];
  for (const it of [...xml.matchAll(/<item[\s\S]*?<\/item>/g)].slice(0, 6)) {
    const b = it[0];
    const title = strip((b.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1] || '');
    const link = strip((b.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    const desc = strip((b.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/) || [])[1] || '');
    if (title && link) out.push({ title: title.slice(0, 140), url: link, snippet: desc.slice(0, 260) });
  }
  if (!out.length) throw new Error(label + ' empty');
  return out;
}
const youm7 = (q) => rssFeed('https://www.youm7.com/rss/SectionNews.aspx?SectionID=65', 'youm7');
const aljaz = (q) => rssFeed('https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9', 'aljazeera');

async function wiki(q) {
  const out = [];
  for (const lang of ['ar', 'en']) {
    try {
      const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=` + encodeURIComponent(q), { headers: { 'user-agent': UA } });
      if (!r.ok) continue;
      const j = await r.json();
      for (const s of (j.query && j.query.search) || []) {
        out.push({ title: s.title, url: `https://${lang}.wikipedia.org/wiki/` + encodeURIComponent(String(s.title).replace(/ /g, '_')), snippet: strip(s.snippet || '').slice(0, 260) });
      }
    } catch (e) {}
    if (out.length) break;
  }
  if (!out.length) throw new Error('wiki empty');
  return out;
}

async function mojeek(q) {
  const r = await fetch('https://www.mojeek.com/search?q=' + encodeURIComponent(q), { headers: { 'user-agent': UA, 'accept-language': 'ar,en;q=0.8' } });
  if (!r.ok) throw new Error('mojeek ' + r.status);
  const html = await r.text();
  const out = [];
  const re = /<a[^>]+class="ob"[^>]+href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<p class="s">([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(html)) && out.length < 6) out.push({ title: strip(m[2]).slice(0, 140), url: m[1], snippet: strip(m[3]).slice(0, 300) });
  if (!out.length) throw new Error('mojeek empty');
  return out;
}

async function gnews(q) {
  const r = await fetch('https://news.google.com/rss/search?hl=ar&gl=EG&ceid=EG:ar&q=' + encodeURIComponent(q), { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error('gnews ' + r.status);
  const xml = await r.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6);
  const out = [];
  for (const it of items) {
    const b = it[1];
    const title = strip((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const link = strip((b.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    const desc = strip((b.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || '');
    const src = strip((b.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || '');
    if (title && link) out.push({ title: (src ? src + ' — ' : '') + title.slice(0, 130), url: link, snippet: desc.slice(0, 260) });
  }
  if (!out.length) throw new Error('gnews empty');
  return out;
}

// نتائج البحث مع المصدر اللي جابها
const ENGINES = [
  ['bing', bing], ['aljazeera', aljaz], ['searx', searx], ['duckduckgo', ddgHtml], ['mojeek', mojeek],
  ['google-news', gnews], ['wikipedia', wiki],
];

export async function engines(q) {
  const out = [];
  for (const [name, fn] of ENGINES) {
    try { const r = await fn(String(q || '')); out.push({ engine: name, ok: true, n: r.length, first: r[0] && r[0].url }); }
    catch (e) { out.push({ engine: name, ok: false, err: String((e && e.message) || e).slice(0, 120) }); }
  }
  return out;
}

export async function webSearch(q, tries = 3) {
  const query = String(q || '').trim().slice(0, 300);
  if (!query) return { engine: '', results: [] };
  for (const [name, fn] of ENGINES) {
    try {
      const results = (await fn(query)).slice(0, tries);
      if (results.length) return { engine: name, results };
    } catch (e) { /* المصدر ده رفض: نجرب اللي بعده */ }
  }
  return { engine: '', results: [] };
}

// نص الصفحة عشان العضو يقتبس منها، ومعاه لينكها
export async function readPage(url, chars = 1200) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
    if (!r.ok) return '';
    const type = String(r.headers.get('content-type') || '');
    if (!/text\/html|text\/plain|application\/xhtml/i.test(type)) return '';
    return strip(await r.text()).slice(0, chars);
  } catch (e) { return ''; }
}

// حزمة بحث جاهزة للموديل: كل نتيجة بنصها ولينكها
export async function research(query, { pages = 2 } = {}) {
  const { engine, results } = await webSearch(query, 4);
  const withText = [];
  for (const r of results.slice(0, pages)) {
    const text = await readPage(r.url);
    withText.push({ ...r, text });
  }
  const pack = (withText.length ? withText : results).map((r, i) => `[${i + 1}] ${r.title}\n${r.url}\n${(r.text || r.snippet || '').slice(0, 900)}`).join('\n\n');
  return { engine, results: withText.length ? withText : results, pack };
}
