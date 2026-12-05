// صفحة جروب نقاش: كلام بس، من غير مراحل ولا نشر.
import { ID } from './identity.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (t) => Number(t || 0) ? new Date(Number(t)).toLocaleTimeString('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }) : '';
const MEMBERS = ['instinct', 'mohamed', 'zylaro'];

const css = `
*{box-sizing:border-box}
body{margin:0;background:#f6f7fb;color:#14202b;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;line-height:1.8;-webkit-text-size-adjust:100%}
main{max-width:760px;margin:0 auto;padding:18px 14px 60px}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
.top b{font-size:15px}
.top a{color:#0f3d3e;text-decoration:none;font-size:13px;font-weight:800;background:#fff;border:1px solid #dbe3e8;border-radius:11px;padding:7px 11px}
.card{background:#fff;border:1px solid #e2e8ee;border-radius:16px;padding:14px;margin-bottom:12px}
h1{font-size:20px;margin:0 0 4px}
.small{color:#64748b;font-size:12.5px}
.members{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.member{display:flex;align-items:center;gap:6px;background:#f1f6f6;border:1px solid #d8e6e5;border-radius:999px;padding:5px 10px;font-size:12.5px;font-weight:700;color:#0f3d3e}
.chat{display:flex;flex-direction:column;gap:9px;max-height:60vh;overflow:auto;padding:4px 2px}
.msg{background:#f4f7f9;border:1px solid #e4eaf0;border-radius:13px;padding:9px 11px}
.msg.me{background:#e8f4f2;border-color:#c8e3df;margin-inline-start:34px}
.msg .who{font-size:12px;font-weight:800;color:#0f3d3e;margin-bottom:2px}
.msg .txt{font-size:14px;white-space:pre-wrap;word-break:break-word}
.msg .tm{font-size:11px;color:#94a3b8;margin-top:3px}
.msg.code .txt{font-family:ui-monospace,Menlo,Consolas,monospace;direction:ltr;text-align:left;background:#0f172a;color:#e2e8f0;border-radius:9px;padding:8px;overflow:auto;font-size:12px}
.composer{display:flex;gap:8px;margin-top:10px}
.composer input{flex:1;min-width:0;border:1px solid #d7e0e7;border-radius:12px;padding:12px;font-family:inherit;font-size:14px;background:#fff}
.composer button{background:#0f3d3e;color:#fff;border:0;border-radius:12px;padding:12px 18px;font-weight:900;font-family:inherit;font-size:14px}
.state{font-size:12.5px;color:#0f625a;margin-top:6px;min-height:18px}
.empty{color:#94a3b8;font-size:13px;text-align:center;padding:14px}
`;

const bubble = (m) => {
  if (m.kind === 'code') return `<div class="msg code${m.me ? ' me' : ''}"><div class="who">${esc(m.who)}</div><div class="txt">${esc(m.text)}</div><div class="tm">${when(m.at)}</div></div>`;
  return `<div class="msg${m.me ? ' me' : ''}"><div class="who">${esc(m.who)}${m.num ? ' · #' + esc(m.num) : ''}</div><div class="txt">${esc(m.text)}</div><div class="tm">${when(m.at)}</div></div>`;
};

export function groupPage({ g = {} } = {}) {
  const id = String(g.id || '');
  const msgs = Array.isArray(g.msgs) ? g.msgs : [];
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0f3d3e">
<title>${esc(g.name || 'جروب')} | شركة الذكاء الاصطناعي</title>
<style>${css}</style></head>
<body><main>
<div class="top"><b>شركة الذكاء الاصطناعي</b><span><a href="/">المشاريع ←</a></span></div>

<section class="card">
<h1>${esc(g.name || 'جروب')}</h1>
<div class="small">جروب نقاش — كلام بس، مفيش مهام ولا نشر. الأعضاء بيردوا على الموضوع.</div>
<form method="post" action="/api/group" onsubmit="return confirm('تمسح الجروب ده؟')" style="margin-top:8px">
<input type="hidden" name="do" value="delete">
<input type="hidden" name="id" value="${esc(id)}">
<button type="submit" style="background:#fff;border:1px solid #e2b8b8;color:#a33;border-radius:10px;padding:6px 12px;font-family:inherit;font-size:12.5px;font-weight:800">امسح الجروب</button>
</form>
<div class="members">${MEMBERS.map(mid => { const p = ID[mid]; return `<span class="member">${esc(p.pic || '👤')} ${esc(p.name)} · #${esc(p.num)}</span>`; }).join('')}</div>
</section>

<section class="card">
<div class="chat" id="chat">${msgs.map(bubble).join('') || '<div class="empty">لسه مفيش كلام. اكتب أول حاجة.</div>'}</div>
<button type="button" id="jumpBtn" hidden style="margin:7px auto 0;display:block;background:#0f3d3e;color:#fff;border:0;border-radius:999px;padding:7px 14px;font-weight:800;font-family:inherit;font-size:12.5px">نزل لآخر الكلام ↓</button>
<form class="composer" method="post" action="/api/group" id="sayForm">
<input type="hidden" name="id" value="${esc(id)}">
<input type="hidden" name="do" value="say">
<input name="text" id="sayText" placeholder="اكتب هنا..." autocomplete="off" required maxlength="800">
<button type="submit">ابعت</button>
</form>
<div class="state" id="state"></div>
</section>
</main>
<script>
(function(){
var ID=${JSON.stringify(id)}, n=${msgs.length};
var chat=document.getElementById('chat'), st=document.getElementById('state');
var jump=document.getElementById('jumpBtn'), stick=true;
function show(on){ if(jump) jump.hidden=!on; }
function scroll(){ if(stick) chat.scrollTop=chat.scrollHeight; }
scroll();
chat.addEventListener('scroll',function(){ var d=chat.scrollHeight-chat.scrollTop-chat.clientHeight; stick=d<70; show(!stick); });
chat.addEventListener('touchstart',function(){ stick=false; show(true); },{passive:true});
chat.addEventListener('wheel',function(){ stick=false; show(true); },{passive:true});
if(jump) jump.addEventListener('click',function(){ chat.scrollTop=chat.scrollHeight; stick=true; show(false); });
document.getElementById('sayForm').addEventListener('submit',async function(e){
  e.preventDefault();
  var box=document.getElementById('sayText'), t=box.value.trim();
  if(!t) return;
  st.textContent='بيتبعت…';
  var fd=new FormData(); fd.append('id',ID); fd.append('do','say'); fd.append('text',t);
  try{ await fetch('/api/group',{method:'POST',body:fd}); box.value=''; st.textContent='الأعضاء بيردوا…'; }
  catch(err){ st.textContent='مشكلة في الاتصال.'; }
});
setInterval(async function(){
  try{
    var r=await fetch('/api/group/live?id='+encodeURIComponent(ID)+'&n='+n,{cache:'no-store'});
    if(!r.ok) return;
    var d=await r.json();
    (d.msgs||[]).forEach(function(m){
      var el=document.createElement('div');
      el.className='msg'+(m.me?' me':'');
      el.innerHTML='<div class="who">'+(m.who||'')+(m.num?' · #'+m.num:'')+'</div><div class="txt"></div><div class="tm">'+(m.time||'')+'</div>';
      el.querySelector('.txt').textContent=m.text||'';
      if(chat.querySelector('.empty')) chat.innerHTML='';
      chat.appendChild(el);
    });
    if(typeof d.total==='number') n=d.total;
    scroll();
    if(d.busy) st.textContent='الأعضاء بيردوا…'; else if((d.msgs||[]).length) st.textContent='';
  }catch(e){}
},3000);
})();
</script>
</body></html>`;
}
