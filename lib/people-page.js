// صفحة لكل واحد في الشركة، وصفحة لكل فريق: الأدوات بالاسم، اللي اتعمل، والملفات.
import { TEAMS } from './rooms.js';
import { ID, person, avatar, people } from './identity.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => esc(String(s || '').replace(/[*#`_]{1,3}/g, '').replace(/\s+/g, ' ').trim().slice(0, n));
const head = (title) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>
*{box-sizing:border-box}body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;color:#111827;margin:0;padding:14px;max-width:720px;margin:0 auto}
a{color:#2563eb;text-decoration:none}.shot{width:100%;max-width:360px;border-radius:10px;border:1px solid #e6e9f0;margin-top:8px;display:block}
.card{background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(16,24,40,.1);padding:14px;margin-bottom:10px}
.nav{display:flex;gap:10px;flex-wrap:wrap;font-size:13px;margin-bottom:10px}
.hero{display:flex;gap:12px;align-items:center}.pic{width:64px;height:64px;border-radius:50%;background:#eef2f7;display:flex;align-items:center;justify-content:center;font-size:32px}
.nm{font-size:18px;font-weight:700}.rl{font-size:12px;color:#6b7280}.id{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#94a3b8}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.chip{font-size:11px;background:#eef2f7;color:#334155;border-radius:999px;padding:4px 10px}
.chip.on{background:#dcfce7;color:#166534}.h{font-size:13px;font-weight:700;margin-bottom:8px}
.item{border-top:1px solid #f1f5f9;padding:8px 0;font-size:13px;line-height:1.6}.item:first-of-type{border-top:0}
.muted{color:#94a3b8;font-size:11.5px}.btn{display:inline-block;background:#2563eb;color:#fff;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:700;margin-top:6px}
pre{white-space:pre-wrap;font-family:inherit;font-size:13px;line-height:1.7;margin:0}
</style></head><body>`;

export function agentPage({ id, steps = [], rooms = null, lastJob = '', pulse = null, quota = null, lastText = '', live = null }) {
  const p = person(id);
  const mine = steps.filter(s => s.team === id);
  const worked = mine.filter(s => s.key.startsWith('work:'));
  const reviewed = mine.filter(s => s.key.startsWith('review:'));
  const meeting = mine.filter(s => s.key.startsWith('meeting:'));
  const done = (rooms && rooms.teams && rooms.teams[id] && rooms.teams[id].done) || [];
  const items = (live && live.items) || [];
  const current = items.filter(i => i.status !== 'done').sort((a, b) => Number(b.at || 0) - Number(a.at || 0))[0] || null;
  const lastDone = items.filter(i => i.status === 'done').sort((a, b) => Number(b.at || 0) - Number(a.at || 0))[0] || null;
  const busy = !!current || items.some(i => i.status !== 'done') || worked.length > 0;
  const state = busy ? 'شغال' : 'مستني قرار منك';
  const img = (mine.find(s => s.key === 'review:image') || {}).data || null;
  return head(p.name) + `
<div class="nav"><a href="/">المشاريع</a>${people().map(m => `<a href="/agent?id=${m.id}">${esc(m.name)}</a>`).join('')}</div>
<div class="card"><div class="hero"><div class="pic">${avatar(p, 46)}</div><div>
<div class="nm">${esc(p.name)}</div><div class="rl">${esc(p.role)}</div><div class="id">ID · #${esc(p.num)}</div>
<div class="chips"><span class="chip ${state === 'شغال' ? 'on' : ''}">${state}</span>${(p.tools || []).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
${(p.takes || []).length ? `<div class="muted" style="margin-top:8px">بياخد: ${(p.takes || []).map(esc).join(' · ')}</div>` : ''}
${p.note ? `<div class="muted" style="margin-top:4px">${esc(p.note)}</div>` : ''}
</div></div></div>

<div class="card"><div class="h">شغال دلوقتي</div><div class="item" id="nowlive">${current ? esc(current.task || 'مهمة') + ' · ' + Math.round(Number(current.age || 0) / 60000) + ' دقيقة' : 'مستني شغل'}</div>
<div class="muted" id="nowkind">${pulse && pulse.text ? esc(pulse.text) : ''}</div></div>

<div class="card"><div class="h">الكود والصورة لحظة بلحظة</div>
<div class="item" id="wipbox" hidden><b id="wiptxt">بيشتغل…</b><div class="muted" id="wipfile"></div></div>
<pre id="codebox" dir="ltr" style="margin:8px 0 0;padding:10px;background:#0f172a;color:#e2e8f0;border-radius:10px;font-size:11.5px;line-height:1.6;overflow:auto;max-height:340px;white-space:pre-wrap;word-break:break-word;text-align:left">لسه مفيش كود اتكتب.</pre>
<div class="muted" id="codemeta" style="margin-top:6px"></div>
<div id="imgbox" hidden style="margin-top:10px"><img id="imgel" style="max-width:100%;border-radius:10px;border:1px solid #e2e8f0" alt="صورة عملها"><div class="muted" id="imgcap"></div></div>
</div>
<script>
(function(){
var MID=${JSON.stringify(id)}, lastCodeAt=0, lastWipKey='';
async function tick(){
try{
var r=await fetch('/api/member/last?id='+encodeURIComponent(MID),{cache:'no-store'});
if(!r.ok)return;
var d=await r.json();
var wb=document.getElementById('wipbox'), wt=document.getElementById('wiptxt'), wf=document.getElementById('wipfile');
if(d.now){
var key=(d.now.kind||'')+'|'+(d.now.file||'');
wb.hidden=false;
wt.textContent=d.now.kind==='image'?'بيعمل صورة أو لوجو دلوقتي…':'بيكتب كود دلوقتي…';
wf.textContent=(d.now.file?'الملف: '+d.now.file:'')+(d.now.title?' · '+d.now.title:'');
} else { wb.hidden=true; }
if(d.code&&d.code.at!==lastCodeAt){
lastCodeAt=d.code.at;
var cb=document.getElementById('codebox');
cb.textContent=d.code.code;
var cm=document.getElementById('codemeta');
cm.textContent=(d.code.file||'')+' · '+new Date(d.code.at).toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'})+(d.code.url?' · '+d.code.url:'');
}
if(d.logo&&d.logo.url){
var ib=document.getElementById('imgbox'), im=document.getElementById('imgel');
if(ib.hidden){ im.src=d.logo.url; ib.hidden=false; document.getElementById('imgcap').textContent='اللوجو أو الصورة اللي عملها'+(d.logo.model?' · '+d.logo.model:''); }
}
}catch(e){}
}
tick(); setInterval(tick,3000);
})();
</script>
<script>
setInterval(async function(){
try{
const r=await fetch('/api/team/live?id=' + encodeURIComponent(${JSON.stringify(id)}),{cache:'no-store'});
if(!r.ok)return;
const d=await r.json();
const m=(d.members||[])[0];
if(!m)return;
const a=document.getElementById('nowlive'), b=document.getElementById('nowkind');
if(a)a.textContent=m.now?('شغال على: '+m.now.task+' · '+Math.max(1,Math.round(Number(m.now.age||0)/60000))+' دقيقة'):'مش شايل شغل دلوقتي';
if(b)b.textContent=m.pulse?(m.pulse+(m.at?' · '+new Date(m.at).toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'}):'')):'';
}catch(e){}
},5000);
</script>
<div class="card"><div class="h">شغال دلوقتي على</div>
${current ? `<div class="item"><b>${esc(current.task || 'مهمة')}</b><div class="muted">شغال · رقم المهمة ${esc(current.job || '')} · من ${Math.round(Number(current.age || 0) / 60000)} دقيقة${current.status === 'waiting' ? ' · المشرف بيتابعها' : ''}</div><a class="btn" href="/job?id=${encodeURIComponent(current.job || '')}">شوف الشغل</a></div>`
: pulse && pulse.text ? `<div class="item">${esc(pulse.text)}${pulse.at ? `<div class="muted">${new Date(pulse.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}</div>` : ''}</div>`
: `<div class="item">مستني قرار منك: مفيش بند متسجل باسمه دلوقتي.</div>`}</div>
${lastDone ? `<div class="card"><div class="h">آخر اللي خلّصه</div><div class="item"><b>${esc(lastDone.task || 'شغل')}</b><div class="muted">${lastDone.at ? new Date(Number(lastDone.at)).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' }) : 'خلص من ' + Math.round(Number(lastDone.age || 0) / 60000) + ' دقيقة'}</div><a class="btn" href="/job?id=${encodeURIComponent(lastDone.job || '')}">افتح النتيجة</a></div></div>` : ''}

${quota ? `<div class="card"><div class="h">الحصة اليومية الباقية</div>${Object.entries(quota).map(([cap, q]) => `<div class="item">${({ video: 'فيديو', image: 'صور', search: 'بحث', model: 'موديل' })[cap] || cap}: <b>${Math.max(0, q.cap - q.used)}</b> من ${q.cap}</div>`).join('')}<div class="muted">بتتجدد ١٢ بالليل.</div></div>` : ''}

<div class="card"><div class="h">اقتراحات ${esc(p.name)}</div>
${mine.length ? mine.slice(-3).map(s => `<div class="item">${clip(s.data && s.data.text, 220)}</div>`).join('') : '<div class="muted">لسه مفيش اقتراحات مسجّلة.</div>'}</div>

<div class="card"><div class="h">اللي أنتجه</div>
${worked.length ? worked.map(s => `<div class="item"><b>${esc((s.data && s.data.title) || 'شغل')}</b><div class="muted">الأداة: ${esc((s.data && s.data.provider) || '—')}</div>${clip(s.data && s.data.text, 260)}</div>`).join('') : '<div class="muted">مفيش شغل مسجّل لسه.</div>'}
${img && img.ok ? `<div class="item"><b>صورة عملها</b><div class="muted">${esc(String(img.model || '').replace('@cf/','Workers AI · '))}</div><img class="shot" src="/api/img?job=${encodeURIComponent(lastJob)}" alt="صورة المهمة"><a class="btn" href="/api/img?job=${encodeURIComponent(lastJob)}&download=1">نزّل الصورة</a></div>` : img && !img.ok ? `<div class="muted">حاول يعمل صورة بس مش اتوفقت: ${esc(img.why || '')}</div>` : ''}
${lastJob ? `<a class="btn" href="/api/file?job=${encodeURIComponent(lastJob)}">نزّل ملف المهمة</a>` : ''}</div>

${reviewed.length ? `<div class="card"><div class="h">مراجعات</div>${reviewed.map(s => `<div class="item">${clip(s.data && s.data.text, 200)}</div>`).join('')}</div>` : ''}
${meeting.length ? `<div class="card"><div class="h">كلامه في الاجتماع</div>${meeting.map(s => `<div class="item">${clip(s.data && s.data.text, 200)}</div>`).join('')}</div>` : ''}
</body></html>`;
}

// بث حي لرسائل جروب المشروع
export function projectLiveJs(id, n) {
  return `<script>
(function(){
  let count = ${Number(n) || 0};
  const box = document.getElementById('grp');
  function bub(m){
    const d = document.createElement('div'); d.className = 'gm' + (m.me ? ' me' : '');
    const w = document.createElement('div'); w.className = 'who'; w.textContent = (m.who||'') + (m.num ? ' · #' + m.num : '');
    d.appendChild(w);
    if (m.quote) { const q = document.createElement('div'); q.className='q'; q.textContent = (m.quote.who||'') + ': ' + (m.quote.text||''); d.appendChild(q); }
    const t = document.createElement('div'); t.textContent = m.text || ''; d.appendChild(t);
    if (m.file) { const a = document.createElement('a'); a.className='btn'; a.href=m.file; a.textContent='نزّل الملف'; d.appendChild(a); }
    return d;
  }
  setInterval(async function(){
    try{
      const r = await fetch('/api/project/live?id=${encodeURIComponent(id)}&n=' + count, {cache:'no-store'});
      if (!r.ok) return;
      const d = await r.json();
      if (!d.msgs || !d.msgs.length) return;
      d.msgs.forEach(function(m){ box.appendChild(bub(m)); });
      count = d.total; box.scrollTop = box.scrollHeight;
    }catch(e){}
  }, 2500);
})();
</script>`;
}

export function teamPage({ id, steps = [], rooms = null, lastJob = '', meeting = null }) {
  const t = person(id);
  const mine = steps.filter(s => s.team === id);
  const work = mine.find(s => s.key.startsWith('work:'));
  const img = (mine.find(s => s.key === 'review:image') || {}).data || null;
  const review = mine.find(s => s.key.startsWith('review:'));
  const done = (rooms && rooms.teams && rooms.teams[id] && rooms.teams[id].done) || [];
  return head('فريق ' + t.name) + `
<div class="nav"><a href="/">الرئيسية</a><a href="/rooms">الغرف</a><a href="/agent?id=${id}">${esc(t.name)}</a></div>
<div class="card"><div class="hero"><div class="pic">${t.pic}</div><div>
<div class="nm">${esc(t.role)}</div><div class="rl">المسؤول: ${esc(t.name)} · ID #${esc(t.num)}</div>
<div class="chips">${(t.tools || []).map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div></div></div></div>

<div class="card"><div class="h">مين عمل إيه</div>
${work ? `<div class="item"><b>${esc((work.data && work.data.title) || 'شغل')}</b><div class="muted">${esc(t.name)} · الأداة: ${esc((work.data && work.data.provider) || '—')}</div></div>` : '<div class="muted">لسه مفيش شغل في آخر مهمة.</div>'}
${review ? `<div class="item"><b>مراجعة</b><div class="muted">${esc((review.data && review.data.reviewer) || '')}</div>${clip(review.data && review.data.text, 220)}</div>` : ''}</div>

<div class="card"><div class="h">اللي الفريق خلّصه</div>
${done.length ? done.map(d => `<div class="item">${esc(d.title)} <span class="muted">· ${esc(d.at || '')}</span></div>`).join('') : '<div class="muted">مفيش حاجة مكتملة لسه.</div>'}
${img && img.ok ? `<div class="item"><b>صورة الفريق</b><img class="shot" src="/api/img?job=${encodeURIComponent(lastJob)}" alt="صورة المهمة"><a class="btn" href="/api/img?job=${encodeURIComponent(lastJob)}&download=1">نزّل الصورة</a></div>` : ''}
${lastJob ? `<a class="btn" href="/api/file?job=${encodeURIComponent(lastJob)}">نزّل الملف النهائي</a>` : ''}</div>

${meeting && meeting.topic ? `<div class="card"><div class="h">آخر اجتماع</div><div class="item"><b>${esc(meeting.topic)}</b><div class="muted">${esc(meeting.at || '')}</div>${clip(meeting.decision, 240)}</div></div>` : ''}
</body></html>`;
}

// صفحة المشروع: شات الفريق، الحالة، الخطة الخارجية، وتغيير الاسم
export function projectPage({ p = {}, st = {}, quota = null, cg = null, team = [], suplog = [], arts = [], progress = null, site = null }) {
  const esc2 = esc;
  const NAMES = { instinct: ['إنستنكت', '00'], mohamed: ['محمد (شريك)', '12'], zylaro: ['Zylaro', '13'] };
  const mins = (ms) => Math.max(1, Math.round(Number(ms || 0) / 60000));
  const tm = (t) => Number(t || 0) ? new Date(Number(t)).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
  return head('مشروع · ' + (p.name || '')) + `
<div class="nav"><a href="/">المشاريع</a></div>
${site && site.has ? `<div class="card" style="border:1px solid #0f3d3e"><div class="h">النتيجة الشغالة</div>
<a class="btn" style="background:#0f3d3e;padding:12px 16px;font-size:13px" href="${esc2(site.url)}">افتح الموقع: ${esc2(site.url)}</a>
<div class="muted" style="margin-top:6px">ده لينك شغال على النت، بيفتح من أي متصفح.</div></div>` : ''}

<div class="card"><div class="h">وصل لفين</div>
${progress ? `
<div class="item"><b>${esc2(progress.stageText)}</b><div class="muted">خلص ${progress.done} من ${progress.total} بند${(arts || []).length ? ` · ${(arts || []).length} ملف مسلّم` : ''}</div></div>
${(progress.pieces || []).length ? progress.pieces.map(x => `<div class="item">${x.art ? '✓' : '•'} <b>بند ${x.n}</b> — ${esc2(x.title)} <span class="muted">· ${esc2(x.by)}</span>
<div class="muted">${x.art ? `اتسلّم ${tm(x.art.at)}` : 'لسه مفتوح'}${x.art && x.art.deploy && x.art.deploy.url ? ` · منشور ${tm(x.art.deploy.at)}` : ''}</div>
${x.art && x.art.deploy && x.art.deploy.url ? `<a class="btn" style="background:#0f3d3e" href="${esc2(x.art.deploy.url)}">افتح الصفحة</a> ` : ''}${x.art ? `<a class="btn" href="/api/piece?id=${encodeURIComponent(x.art.id)}">نزّل الملف</a>` : ''}</div>`).join('') : '<div class="muted">لسه مفيش تقسيم مسجّل.</div>'}
` : '<div class="muted">لسه مفيش تنفيذ متسجل في المشروع ده.</div>'}
</div>

<div class="card"><div class="hero" style="padding:14px"><div class="hi">مشروع</div><div class="ht" style="font-size:20px">${esc2(p.name)}</div>
<div class="hs">${st.total ? `خلص ${st.done} · شغال ${st.running} · مستني ${st.waiting}` : 'لسه مفيش شغل متسجل'}</div></div>
<form method="post" action="/api/project" style="display:flex;gap:8px;margin-top:8px">
  <input type="hidden" name="id" value="${esc2(p.id)}"><input type="hidden" name="do" value="rename">
  <input name="name" value="${esc2(p.name)}" style="flex:1;padding:10px;border:1px solid #d7dbe3;border-radius:10px;font:inherit">
  <button type="submit" style="background:#0f3d3e;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-weight:700">غيّر الاسم</button>
</form></div>

${(() => { const shown = new Set(((progress && progress.pieces) || []).filter(x => x.art).map(x => x.art.id));
  const extra = (arts || []).filter(a => !shown.has(a.id));
  return extra.length ? `<div class="card"><div class="h">ملفات تانية في المشروع</div>${extra.map(a => `<div class="item"><b>${esc2(a.by || 'عضو')}</b> — ${esc2(a.title || 'جزء')}
<div class="muted">${a.at ? tm(a.at) : ''} · ملف مسلّم</div><a class="btn" href="/api/piece?id=${encodeURIComponent(a.id)}">نزّل الملف</a></div>`).join('')}</div>` : ''; })()}

<div class="card"><div class="h">المشرف — مين شغال على إيه دلوقتي</div>
${['instinct', 'mohamed', 'zylaro'].map(id => { const m = (team || []).find(x => x.id === id) || {}; const cur = m.cur; const nm = NAMES[id];
  return `<div class="item"><b>${esc2(nm[0])} · #${esc2(nm[1])}</b>
  <div class="muted">${cur ? `${cur.waiting ? 'مستني' : cur.stalled ? 'واقف من' : 'شغال على'}: ${esc2(String(cur.task || '').slice(0, 90))} · ${mins(cur.age)} دقيقة` : 'مش شايل حاجة في المشروع ده'}</div></div>`; }).join('')}
${(suplog || []).length ? `<div class="muted" style="margin-top:8px">آخر حركة للمشرف:</div>` + suplog.map(e => `<div class="muted">${tm(e.at)} · ${esc2(e.line || '')}${e.next ? ` · الخطوة: ${esc2(e.next)}` : ''}</div>`).join('') : `<div class="muted" style="margin-top:8px">المشرف بيبص كل دقيقة، ومفيش حاجة واقفة اتسجلت هنا.</div>`}
</div>

<style>
.grp{background:#f6f7f9;border:1px solid #e6e9ef;border-radius:18px;padding:12px;max-height:62vh;overflow:auto}
.gm{max-width:88%;background:#fff;border-radius:16px;border-top-right-radius:6px;padding:9px 12px;margin:8px 0;font-size:13.5px;line-height:1.7;box-shadow:0 1px 2px rgba(16,24,40,.06);border:1px solid #eceff4;border-right:3px solid #0f3d3e}
.gm.me{background:#0f3d3e;color:#f8fafc;border:0;border-radius:16px;border-top-left-radius:6px;margin-right:auto;margin-left:0}
.gm .who{font-size:11px;font-weight:800;letter-spacing:.2px;color:#0f3d3e;margin-bottom:3px}
.gm.me .who{color:#a7f3d0}
.gm .q{background:#f1f4f8;border-right:3px solid #94a3b8;border-radius:8px;padding:5px 8px;font-size:11.5px;color:#475569;margin-bottom:6px}
.gm.me .q{background:rgba(255,255,255,.12);color:#e2e8f0;border-right-color:#5eead4}
.gm .tm{font-size:10px;color:#9aa5b4;text-align:left;margin-top:4px}
.gm.me .tm{color:#94d3c1}
.gm a.btn{color:#fff;background:#1d4ed8;padding:6px 12px;border-radius:9px;font-size:12px;font-weight:700;text-decoration:none;display:inline-block;margin-top:6px}
.gsend{display:flex;gap:8px;margin-top:10px}
.gsend input{flex:1;background:#fff;border:1px solid #dfe4ec;border-radius:22px;padding:12px 15px;font:inherit;font-size:13px}
.gsend button{background:#0f3d3e;color:#fff;border:0;border-radius:22px;padding:12px 20px;font-weight:800;font-family:inherit}
.mgr{display:flex;align-items:center;gap:10px}
.mgr .badge{width:34px;height:34px;border-radius:12px;background:#0f3d3e;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px}
</style>
<div class="card"><div class="mgr"><div class="badge">00</div><div><div class="h" style="margin:0">إنستنكت — مدير الاجتماع</div><div class="muted">فتح الاجتماع · وزّع ${(p.msgs || []).filter(m => m.kind === 'split').length} بند · خلص ${(p.msgs || []).filter(m => m.kind === 'done-piece').length}${st.total ? ' من ' + st.total : ''}</div></div></div></div>
<div class="card"><div class="h">شات المشروع (جروب)</div>
<div class="grp" id="grp">
${(p.msgs || []).map((m, i) => { const q = m.replyTo != null && p.msgs[m.replyTo] ? p.msgs[m.replyTo] : null; return `<div class="gm ${m.me ? 'me' : ''}"><div class="who">${esc2(m.who)}${m.num ? ' · #' + esc2(m.num) : ''}</div>${q ? `<div class="q">${esc2(q.who)}: ${esc2(String(q.text || '').slice(0, 80))}</div>` : ''}<div>${esc2(m.text)}</div>${m.file ? `<a class="btn" href="${esc2(m.file)}">نزّل الملف</a>` : ''}<div class="tm">${new Date(m.at || Date.now()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}</div></div>`; }).join('')}
</div>
<form method="post" action="/api/project" class="gsend">
  <input type="hidden" name="id" value="${esc2(p.id)}"><input type="hidden" name="do" value="say">
  <input name="text" placeholder="اكتب في الجروب…" autocomplete="off">
  <button type="submit">ابعت</button>
</form>
<div class="muted">الأعضاء بيردوا على بعض وعليك هنا، وكل رد بيقتبس الرسالة اللي بيرد عليها.</div></div>
${projectLiveJs(p.id, (p.msgs || []).length)}


</body></html>`;
}
