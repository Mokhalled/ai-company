// صفحة المهمة الواحدة: مرحلتها، اللي بيحصل فيها، النتيجة، والصورة لو فيه.
import { ID, person } from './identity.js';
import { VOICE_JS, VOICE_CSS } from './voice.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STEPS = ['meeting', 'split', 'work:research', 'work:writing', 'work:review', 'review', 'image', 'final', 'done'];

export const jobPage = ({ job, run, img, file = null, discussion = [], pieces = [], inline = '' }) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>مهمة ${esc(job)}</title><style>
*{box-sizing:border-box}body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;margin:0;color:#1b1b1b;line-height:1.7}
main{max-width:760px;margin:0 auto;padding:18px 14px 40px}
.nav{display:flex;gap:14px;font-size:.9rem;margin-bottom:14px;flex-wrap:wrap}.nav a{color:#2563eb;text-decoration:none}
.card{background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(16,24,40,.1);padding:14px;margin-bottom:10px}
h1{font-size:1.2rem;margin:0 0 6px}h2{font-size:1rem;margin:0 0 8px}
.muted{color:#5c6577;font-size:.86rem}
.bar{height:8px;background:#eef1f6;border-radius:999px;overflow:hidden;margin:10px 0}
.bar i{display:block;height:100%;background:#2563eb;border-radius:999px;transition:width .4s}
.ev{padding:6px 10px;border-right:3px solid #ccc;margin:5px 0;white-space:pre-wrap;font-size:13px;color:#333;background:#fafafa;border-radius:6px}
.ev.meeting{border-color:#69c}.ev.work{border-color:#6a6}.ev.review{border-color:#a6a}.ev.final{border-color:#333}
.res{white-space:pre-wrap;background:#f2f8f2;border:1px solid #cfe6cf;border-radius:10px;padding:14px;font-size:.95rem}
.btn{display:inline-block;margin-top:10px;background:#2563eb;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:600;font-size:.9rem}
img.shot{width:100%;border-radius:12px;border:1px solid #e6e9f0}
${VOICE_CSS}
</style></head><body><main>
<div class="nav"><a href="/">الرئيسية</a><a href="/meeting">الاجتماع</a><a href="/projects">المشاريع</a><a href="/watch">المشرف</a></div>
<h1>مهمة: ${esc(run.task || '')}</h1>
<div class="muted">${(run.owner === 'instinct' || run.owner === 'mohamed') ? `اللي عملها: ${esc(person(run.owner).name)} · #${esc(person(run.owner).num)} · ` : ''}رقم المهمة ${esc(job)} · الحالة <span id=st>${run.status === 'done' ? 'خلص' : run.status === 'error' ? 'وقف' : run.status === 'waiting' ? 'مستني إنستنكت' : 'شغال'}</span></div>
<div class="bar"><i id=pb style="width:${run.status === 'done' ? 100 : 8}%"></i></div>
${img ? `<div class="card"><h2>الصورة اللي الفريق عملها</h2><img class="shot" src="/api/img?job=${encodeURIComponent(job)}" alt="صورة المهمة"><a class="btn" href="/api/img?job=${encodeURIComponent(job)}&download=1">نزّل الصورة</a></div>` : ''}
${discussion.length ? `<div class="card"><h2>النقاش</h2>${discussion.map(m => `<div class="ev" style="border-color:#69c"><b>${esc(m.who || '')}${m.num ? ' · #' + esc(m.num) : ''}</b><div>${esc(m.text || '')}</div></div>`).join('')}</div>` : ''}
${inline ? `<div class="card"><h2>النتيجة</h2><div class=res>${esc(inline)}</div></div>` : ''}
${pieces.length ? `<div class="card"><h2>ملفات البنود</h2>${pieces.map(pc => `<div class="ev"><b>${esc(pc.by || '')}${pc.num ? ' · #' + esc(pc.num) : ''}</b> — ${esc(pc.title || '')}<div><a class="btn" href="/api/piece?id=${encodeURIComponent(pc.id)}">نزّل الملف</a></div></div>`).join('')}</div>` : ''}
<div class="card"><div id=log></div></div>
<div class="card" id=outc ${run.status === 'done' ? '' : 'hidden'}><h2>النتيجة</h2><div class=res id=res>${esc(inline || run.result || '')}</div>
${file ? `<a class="btn" href="/api/dfile?job=${encodeURIComponent(job)}">نزّل ${esc(file.name || 'الملف')}</a>` : `<a class="btn" href="/api/file?job=${encodeURIComponent(job)}">نزّل الملف</a>`}
<button class="btn" id=spk style="background:#f1f5f9;color:#1e3a8a;border:0;margin-right:8px">🔊 اسمع</button></div>
</main>
<script>${VOICE_JS}</script>
<script>
const $=i=>document.getElementById(i);
const cls={meeting:'meeting',work:'work',review:'review',final:'final'};
const at=s=>{const i=Math.max(0,['meeting','split','work:research','work:writing','work:review','review','image','final','done'].indexOf(s));return Math.round(((i+1)/9)*100);};
$('spk').onclick=()=>VI.speak($('res').textContent,()=>{});
(async()=>{
 for(let n=0;n<200;n++){
  try{
   const r=await fetch('/api/progress?job=${esc(job)}',{cache:'no-store'});const j=await r.json();
   if(j&&j.stage){$('pb').style.width=at(j.stage)+'%';$('st').textContent=j.status==='done'?'خلص':j.status==='error'?'وقف':j.status==='waiting'?'مستني إنستنكت':'شغال';}
   const log=$('log');if(j&&(j.events||[]).length){log.innerHTML='';j.events.forEach(e=>{const d=document.createElement('div');d.className='ev '+(cls[e.stage]||'');d.textContent=(e.who?e.who+': ':'')+e.msg;log.appendChild(d);});}
   if(j&&j.status==='done'){$('outc').hidden=false;$('res').textContent=j.result||'';$('pb').style.width='100%';return;}
   if(j&&j.status==='error'){$('outc').hidden=false;$('res').textContent=j.error||'فشلت المهمة.';return;}
  }catch(e){}
  await new Promise(s=>setTimeout(s,2500));
 }
})();
</script></body></html>`;
