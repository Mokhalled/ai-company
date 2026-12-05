// صفحة الاجتماع: محمد جالس وسط الثلاثة، بيكتب وبيوجّه وهم شغالين.
import { ID, people, avatar } from './identity.js';
import { VOICE_JS, VOICE_CSS } from './voice.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const bubble = (m) => {
  const p = (m.num ? Object.values(ID).find(x => x.num === String(m.num)) : null) || Object.values(ID).find(x => x.name === m.w);
  const num = m.num || (p ? p.num : '');
  const pic = m.pic || (p ? p.pic : '🙂');
  const spk = m.me ? '' : `<button class="spk" type="button" data-t="${esc(m.t)}">🔊 اسمع</button>`;
  const av = p ? avatar(p, 15) : esc(pic);
  return `<div class="m ${m.me ? 'mine' : 'them'}"><div class="who">${av} ${esc(m.w)}${num ? ` · #${esc(num)}` : ''}</div>${esc(m.t)}${spk}</div>`;
};

export function meetingPage({ meeting, job = '', stage = '', outside = null, round = null }) {
  const ps = people();
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>الاجتماع</title><style>
*{box-sizing:border-box}body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;color:#111827;margin:0 auto;padding:14px;max-width:720px}
a{color:#2563eb;text-decoration:none}.card{background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(16,24,40,.1);padding:12px;margin-bottom:10px}
.nav{display:flex;gap:10px;font-size:13px;margin-bottom:10px;flex-wrap:wrap}
.people{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.p{display:flex;gap:8px;align-items:center;background:#fcfcfd;border:1px solid #eef0f3;border-radius:12px;padding:8px}
.p.me{background:#eff6ff;border-color:#bfdbfe}
.pic{width:42px;height:42px;border-radius:50%;background:#eef2f7;display:flex;align-items:center;justify-content:center;font-size:22px;flex:0 0 42px}
.nm{font-size:12.5px;font-weight:700}.rl{font-size:10.5px;color:#6b7280}.id{font-family:ui-monospace,Menlo,monospace;font-size:9.5px;color:#94a3b8}
.chat{display:flex;flex-direction:column;gap:8px;max-height:38vh;overflow:auto}
.m{max-width:88%;padding:8px 10px;border-radius:12px;font-size:12.5px;line-height:1.6}
.them{background:#f3f4f6;align-self:flex-start}.mine{background:#2563eb;color:#fff;align-self:flex-end}
.who{font-size:10px;color:#94a3b8;margin-bottom:2px}.mine .who{color:#dbeafe}
.composer{position:sticky;bottom:0;background:#fff;border-radius:14px;box-shadow:0 -2px 10px rgba(16,24,40,.08);padding:10px;display:flex;gap:8px;align-items:center}
input{flex:1;background:#f4f6f8;border:0;border-radius:10px;padding:12px;font-size:13px;font-family:inherit}
button{background:#2563eb;color:#fff;border:0;border-radius:10px;padding:12px 16px;font-size:13px;font-weight:700;font-family:inherit}
.muted{font-size:11px;color:#94a3b8;text-align:center;margin-top:6px}
.mic{background:#eef2ff;color:#1e3a8a;padding:12px 14px}.mic.on{background:#2563eb;color:#fff}
.spk{background:transparent;color:#94a3b8;font-size:10px;padding:0 2px;margin-top:2px}
.vs{display:flex;align-items:center;gap:6px;font-size:11px;color:#6b7280;margin-top:8px;justify-content:center}
.vs input{flex:0 0 auto;width:auto}
${VOICE_CSS}
</style></head><body>
<div class="nav"><a href="/">الرئيسية</a><a href="/meeting">الاجتماع</a><a href="/projects">المشاريع</a><a href="/watch">المشرف</a></div>

<div class="card"><div class="nm" style="font-size:14px">غرفة الاجتماع</div><div class="rl">${esc(meeting.topic || 'اجتماع مفتوح')} ${meeting.at ? '· ' + esc(meeting.at) : ''} · ${['','١','٢','٣','٤','٥','٦'][ps.length] || ps.length} مشاركين${stage ? ' · ' + esc(stage) : ''}</div></div>

<div class="card"><div class="people">
${ps.map(p => `<div class="p ${p.id === 'me' ? 'me' : ''}"><div class="pic">${avatar(p, 42)}</div><div><div class="nm">${esc(p.name)}${p.id === 'me' ? ' (أنت)' : ''}</div><div class="rl">${esc(p.role)}</div><div class="id">ID · #${esc(p.num)}</div></div></div>`).join('')}
</div></div>

<div class="card"><div class="chat" id="chat" data-bottom="1">
${(meeting.msgs || []).map(bubble).join('') || '<div class="muted">لسه مفيش كلام. ابدأ إنت.</div>'}
</div></div>

${round && round.rows ? `<div class="card"><div class="nm" style="font-size:13px">جولة القدرات قبل التقسيم</div>
<div class="rl">المهمة: ${esc(round.task)}</div>
${round.rows.map(r => `<div class="m them" style="max-width:100%;margin-top:8px"><div class="who">${esc(r.name)} · #${esc(r.num)}${r.took ? ' · خد المهمة' : ''}</div>${esc(r.claim)}${r.took ? `<div class="rl" style="margin-top:4px">خدها لأن: ${esc(r.why)}</div>` : ''}</div>`).join('')}</div>` : ''}

${outside && outside.turns && outside.turns.length ? `<div class="card"><div class="nm" style="font-size:13px">رأي خارجي ومناقشة</div><div class="rl">الموضوع: ${esc(outside.topic)} · الموديل: ${esc(outside.model || '')}</div>
${(outside.brief || []).map(l => `<div class="m them" style="max-width:100%;margin-top:8px">${esc(l)}</div>`).join('') || '<div class="muted">مفيش ملخص.</div>'}
<details style="margin-top:8px"><summary class="rl">النص الكامل للمناقشة</summary>${(outside.turns || []).map(t => `<div class="m them" style="max-width:100%;margin-top:6px"><div class="who">${esc(t.name)}</div>${esc(t.text)}</div>`).join('')}</details></div>` : ''}

<div class="card"><div class="nm" style="font-size:13px">اسأل برة وخد رأي تاني</div>
<div class="rl">بنسأل موديل GPT مجاني، ونتناقش معاه ٣ دور، ونلخص اللي اتفقنا عليه.</div>
<div style="display:flex;gap:8px;margin-top:8px"><input id="ot" placeholder="الموضوع اللي عايز رأي فيه…"><button id="ob" type="button">اسأل</button></div>
<div class="muted" id="ohint"></div></div>

<div class="composer">
  <button id="mic" class="mic" type="button" hidden>🎤</button>
  <button id="ib" class="mic" type="button" title="ابعت المهمة لإنستنكت">🧠</button>
  <button id="mb" class="mic" type="button" title="ابعت المهمة لمحمد">👤</button>
  <input id="t" placeholder="اكتب أو اتكلم…" autocomplete="off">
  <button id="s">إرسال</button>
</div>
<label class="vs"><input type="checkbox" id="vs"> 🔊 اسمع ردودهم بصوت</label>
<div class="muted" id="hint">كلامك بيوصل للثلاثة، ولو فيه مهمة شغالة بيغيّر خطتها على طول</div>
<script>${VOICE_JS}</script>
<script>
const chat=document.getElementById('chat'),inp=document.getElementById('t'),btn=document.getElementById('s'),hint=document.getElementById('hint');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PICS=${JSON.stringify(Object.fromEntries(Object.values(ID).map(p => [p.name, p.pic])))};
const NUMS=${JSON.stringify(Object.fromEntries(Object.values(ID).map(p => [p.name, p.num])))};
chat.scrollTop=chat.scrollHeight;
function add(m){const d=document.createElement('div');d.className='m '+(m.me?'mine':'them');
 d.innerHTML='<div class="who">'+(PICS[m.w]||'🙂')+' '+esc(m.w)+(NUMS[m.w]?' · #'+NUMS[m.w]:'')+'</div>'+esc(m.t);
 if(!m.me){const b=document.createElement('button');b.className='spk';b.type='button';b.textContent='🔊 اسمع';b.onclick=()=>VI.speak(m.t,st=>{hint.textContent=st||'';});d.appendChild(b);}
 chat.appendChild(d);chat.scrollTop=chat.scrollHeight;
 if(!m.me&&document.getElementById('vs').checked)VI.speak(m.t,st=>{hint.textContent=st||'';});}
const sendTo=async(btn,member,name,num,pic)=>{const t=inp.value.trim();if(!t){hint.textContent='اكتب المهمة الأول.';return;}
 btn.disabled=true;hint.textContent='بتبعت لـ'+name+'…';
 try{const r=await fetch('/api/instinct',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task:t,member})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){hint.textContent=j.error||'مش قادر أسجل المهمة.';}
  else{inp.value='';add({w:name,num,pic,t:'استلمت المهمة: '+t.slice(0,70)+' — هشتغل عليها وأحط النتيجة هنا.'});hint.innerHTML='اتسجلت في <a href="/job?id='+encodeURIComponent(j.job)+'">صفحة المهمة</a>.';}
 }catch(e){hint.textContent='مشكلة في الاتصال.'}
 btn.disabled=false;};
const ib=document.getElementById('ib'), mb=document.getElementById('mb');
ib.onclick=()=>sendTo(ib,'instinct','إنستنكت','00','🧠');
mb.onclick=()=>sendTo(mb,'mohamed','محمد','12','👤');
const mic=document.getElementById('mic');
if(VI.canListen)mic.hidden=false;
document.querySelectorAll('.m.them .spk').forEach(b=>{b.onclick=()=>VI.speak(b.dataset.t,st=>{hint.textContent=st||'';});});
mic.onclick=()=>VI.listen(mic,t=>{inp.value=t;hint.textContent='قول خلاص، اضغط إرسال.';},st=>{hint.textContent=st;});
btn.onclick=async()=>{const t=inp.value.trim();if(!t)return;inp.value='';add({w:'محمد',me:true,t});
 hint.textContent='الثلاثة بيفكروا…';btn.disabled=true;
 try{const r=await fetch('/api/say',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:t,job:${JSON.stringify(job)}})});
  const j=await r.json();
  if(j.error){hint.textContent=j.error;} else {(j.msgs||[]).filter(m=>!m.me).slice(-3).forEach(add);hint.textContent='تمام، وصلهم.';}
 }catch(e){hint.textContent='مشكلة في الاتصال. جرّب تاني.';} btn.disabled=false;};
inp.addEventListener('keydown',e=>{if(e.key==='Enter')btn.click();});
const ob=document.getElementById('ob');
if(ob)ob.onclick=async()=>{const ot=document.getElementById('ot');const oh=document.getElementById('ohint');
 const topic=ot.value.trim(); if(!topic){oh.textContent='اكتب الموضوع الأول.';return;}
 ob.disabled=true;oh.textContent='بنسأل برة ونتناقش… ممكن تاخد دقيقة.';
 try{const r=await fetch('/api/outside',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){oh.textContent=j.error||'مش قادر دلوقتي.';}else{oh.textContent='تم. النقاش الملخص فوق.';setTimeout(()=>location.reload(),900);}
 }catch(e){oh.textContent='مشكلة في الاتصال.'} ob.disabled=false;};
</script>
<script>
(function(){
  let n = ${(meeting.msgs || []).length};
  const chat = document.getElementById('chat');
  function bub(m){
    const d = document.createElement('div'); d.className = 'm ' + (m.me ? 'mine' : 'them');
    const w = document.createElement('div'); w.className = 'who';
    w.textContent = (m.w || '') + (m.num ? ' · #' + m.num : '');
    d.appendChild(w); d.appendChild(document.createTextNode(m.t || ''));
    return d;
  }
  setInterval(async function(){
    try {
      const r = await fetch('/api/meet/live?n=' + n, { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      if (!d.turns || !d.turns.length) return;
      d.turns.forEach(function(m){ chat.appendChild(bub(m)); });
      n = d.total; chat.scrollTop = chat.scrollHeight;
    } catch (e) {}
  }, 2500);
})();
</script>
</body></html>`;
}
