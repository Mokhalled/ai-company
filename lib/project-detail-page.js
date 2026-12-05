// كود كتبه ChatGPT (حساب مجاني) — صفحة تفاصيل المشروع بالشات الخاص لكل عضو.

const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));

const MEMBERS = [
{id:'instinct',name:'إنستنكت',num:'00',role:'مدير الفريق',pic:'🧠'},
{id:'mohamed',name:'محمد (شريك)',num:'12',role:'التنفيذ والملفات',pic:'👤'},
{id:'zylaro',name:'Zylaro',num:'13',role:'التنفيذ والمراجعة',pic:'🙂'}
];

function stageNumber(stage,status){
const s=String(stage||'').toLowerCase();
if(status==='done'||s==='done'||s==='final'||s==='closed')return 4;
if(s.startsWith('review'))return 3;
if(s.startsWith('work')||s.startsWith('piece'))return 2;
if(s.startsWith('split'))return 1;
if(s.startsWith('talk')||s==='meeting'||s==='')return 0;
return 0;
}

function stageHTML(stage,status){
const active=stageNumber(stage,status);
const labels=['الاجتماع','تقسيم الشغل','التنفيذ','المراجعة','النتيجة'];
return '<div class="stages">'+labels.map((x,i)=>
'<div class="stage '+(i<active?'done':i===active?'active':'')+'"><div class="track"></div><span>'+x+'</span></div>'
).join('')+'</div>';
}

function bubble(m){
const mine=!!m.me||m.who==='محمد';
return '<article class="bubble '+(mine?'mine':'')+'">'+
'<div class="who">'+esc(m.who||'عضو الفريق')+
(m.num?' · #'+esc(m.num):'')+'</div>'+
'<div class="message">'+((m.kind==='code')?'<pre dir="ltr" style="text-align:left;direction:ltr;white-space:pre-wrap;overflow:auto;max-height:280px;font-size:11px;line-height:1.7;background:#0b2b2c;color:#d7f5ee;padding:10px;border-radius:10px;margin:0">'+esc(m.text||'')+'</pre>':esc(m.text||''))+'</div>'+
((m.file&&/\.(png|jpe?g|webp|gif)(\?|$)/i.test(String(m.file)))?'<img class="shot" src="'+esc(m.file)+'" alt="صورة" style="max-width:100%;border-radius:12px;margin-top:8px">':'')+
(m.file?'<a class="filelink" href="'+esc(m.file)+'">'+(/\.(png|jpe?g|webp|gif)(\?|$)/i.test(String(m.file))?'افتح الصورة':'تنزيل الملف')+'</a>':'')+
'<time>'+ (m.at?new Date(Number(m.at)).toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'}):'')+'</time>'+
'</article>';
}

export function projectPage({p={},st={},stage='',job='',result='',files=[],site=null,progress=null,team=[],suplog=[]}={}){
const id=String(p.id||'');
const safeFiles=Array.isArray(files)?files:[];
const messages=Array.isArray(p.msgs)?p.msgs:[];
const projectFiles=safeFiles.length?safeFiles:messages.filter(m=>m.file).map(m=>({
name:m.title||'ملف التنفيذ',
url:m.file
}));

const rounds=Number(p.rounds||0);
const status=p.status==='running'?'شغال دلوقتي':('مفتوح للتطوير'+(rounds?' · خلصت '+rounds+' جولة':''));

return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0f3d3e">
<title>${esc(p.name||'المشروع')} | شركة الذكاء الاصطناعي</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f4f6f8;color:#17212b;font-family:"Segoe UI",Tahoma,Arial,sans-serif;line-height:1.8}
a{text-decoration:none;color:#0f625a}
button,input{font:inherit}
.wrap{max-width:760px;margin:auto;padding:13px 12px 45px}
.nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:10px}
.brand{font-size:15px;font-weight:900;color:#0f3d3e}
.nav a{font-size:12px;font-weight:700}
.card{background:#fff;border:1px solid #e6e9f0;border-radius:16px;padding:15px;margin-bottom:12px;box-shadow:0 2px 8px #10203008}
.eyebrow{font-size:11px;color:#8b96a2;font-weight:700}
h1{font-size:21px;color:#0f3d3e;margin:3px 0 7px;overflow-wrap:anywhere}
h2{font-size:15px;color:#0f3d3e;margin:0 0 12px}
.small{font-size:11px;color:#8b96a2}
.meta{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
.pill{font-size:10px;font-weight:800;padding:4px 10px;border-radius:30px;background:#eaf1ee;color:#0f625a}
.pill.gold{background:#fff4d9;color:#806019}
.stages{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin-top:17px}
.stage{text-align:center;min-width:0}
.track{height:5px;border-radius:20px;background:#e8ebef;margin-bottom:7px}
.stage.done .track{background:#0f625a}
.stage.active .track{background:#f5c05a}
.stage span{font-size:9px;color:#929ba6;white-space:nowrap}
.stage.active span{font-weight:900;color:#0f3d3e}
.stage.done span{color:#0f625a}
.stats{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.stat{background:#f7f9fa;border:1px solid #e9edf0;border-radius:10px;padding:7px 10px;font-size:11px}
.rename{display:flex;gap:7px;margin-top:13px}
.rename input{min-width:0;flex:1;border:1px solid #dce2e7;border-radius:9px;padding:9px;background:#fafbfc}
.rename button,.send{border:0;border-radius:9px;background:#0f3d3e;color:#f5c05a;padding:9px 13px;font-size:12px;font-weight:800}
.members{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:12px}
.member{border:1px solid #e7ebee;background:#fafbfc;border-radius:12px;padding:10px 5px;text-align:center}
.member .avatar{width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:#0f3d3e;color:#f5c05a;font-size:19px;margin:0 auto 5px}
.member strong{display:block;font-size:11px;color:#0f3d3e}
.member span{display:block;font-size:9px;color:#929ba6}
.tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:9px}
.tab{flex:1;min-width:90px;border:1px solid #e4e9ec;background:#f7f9fa;border-radius:10px;padding:9px 7px;font-size:11px;font-weight:800;color:#65717b}
.tab.active{background:#0f3d3e;color:#f5c05a;border-color:#0f3d3e}
.chat{background:#f7f9fa;border:1px solid #e6e9ed;border-radius:13px;padding:10px;min-height:120px;max-height:440px;overflow:auto;display:flex;flex-direction:column;gap:8px}
.bubble{max-width:92%;align-self:flex-start;background:#fff;border:1px solid #e8ecef;border-right:3px solid #0f625a;border-radius:12px;padding:9px 11px;overflow-wrap:anywhere}
.bubble.mine{align-self:flex-end;background:#0f3d3e;border:0;color:#fff;border-radius:12px 12px 3px 12px}
.who{font-size:10px;font-weight:900;color:#0f625a;margin-bottom:3px}
.bubble.mine .who{color:#f5c05a}
.message{font-size:12px;white-space:pre-wrap;line-height:1.8}
.bubble time{display:block;font-size:9px;color:#9ca6ae;margin-top:4px}
.bubble.mine time{color:#c6d8d3}
.filelink{display:inline-block;margin-top:5px;font-size:10px;font-weight:800;color:#0f625a}
.bubble.mine .filelink{color:#f5c05a}
.composer{display:flex;gap:7px;margin-top:9px}
.composer input{min-width:0;flex:1;border:1px solid #dce2e7;border-radius:11px;padding:11px;background:#fff;font-size:12px}
.send{padding:9px 16px}
.empty{text-align:center;padding:22px 8px;color:#929ba6;font-size:12px}
.result{white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f9f8;border:1px solid #e7eeeb;border-right:3px solid #0f625a;border-radius:12px;padding:13px;font-size:13px;line-height:2}
.fileitem{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border:1px solid #e8ecef;background:#fafbfc;border-radius:10px;margin-top:7px}
.filename{font-size:11px;font-weight:700;overflow-wrap:anywhere}
.download{background:#0f3d3e;color:#f5c05a;border-radius:8px;padding:6px 11px;font-size:10px;font-weight:800;white-space:nowrap}
.plan{white-space:pre-wrap;font-size:12px;line-height:1.9}
.notice{font-size:10px;color:#929ba6;margin-top:9px}
.error{color:#a33128;font-size:11px;margin-top:7px}
.opinion{border-top:1px solid #edf0f2;padding:9px 0;font-size:12px}
[hidden]{display:none!important}
@media(max-width:370px){.stage span{font-size:8px}.member strong{font-size:10px}h1{font-size:18px}}
</style>
</head>
<body>
<main class="wrap">
<header class="nav">
<div class="brand">شركة الذكاء الاصطناعي</div>
<a href="/projects">المشاريع ←</a>
</header>

<section class="card">
<div class="eyebrow">مساحة عمل المشروع</div>
<h1>${esc(p.name||'مشروع بدون اسم')}</h1>
<div class="small">${esc(p.task||'')}</div>
<div class="meta" style="margin-top:9px">
<span class="pill" id="projectStatus">${status}</span>
<span class="small">ID: ${esc(id)}</span>
</div>
<div class="stats">
<div class="stat">خلص: <b id="doneCount">${Number(st.done||0)}</b></div>
<div class="stat">شغال: <b id="runningCount">${Number(st.running||0)}</b></div>
<div class="stat">مستني: <b id="waitingCount">${Number(st.waiting||0)}</b></div>
</div>
${stageHTML(stage|| (p.status==='running'?'meeting':'done'),p.status)}
<form class="rename" method="post" action="/api/project">
<input type="hidden" name="id" value="${esc(id)}">
<input type="hidden" name="do" value="rename">
<input name="name" maxlength="60" placeholder="غيّر اسم المشروع" value="${esc(p.name||'')}">
<button type="submit">حفظ الاسم</button>
</form>
</section>

<section class="card" style="border:1.5px solid #0f3d3e">
<h2>أضف على المشروع</h2>
<div class="small">المشروع مفتوح دايماً، في أي وقت. اكتب اللي عايز تضيفه أو تعدّله، والفريق هيقسّمه وينفذه ويحدّث الصفحة، وكل الشغل القديم بيفضل زي ما هو.</div>
<form class="composer" method="post" action="/api/project" id="addForm">
<input type="hidden" name="id" value="${esc(id)}">
<input type="hidden" name="do" value="say">
<input name="text" id="addText" placeholder="مثال: ضيفوا قسم أسعار وقسم آراء عملاء" autocomplete="off" required maxlength="500">
<button class="send" type="submit">أضف</button>
</form>
</section>

${site&&site.has?`<section class="card" style="border:1.5px solid #0f3d3e">
<h2>النتيجة الشغالة</h2>
<a class="download" style="display:inline-block;padding:12px 16px;font-weight:900;font-size:13px" href="${esc(site.url)}">افتح الصفحة: ${esc(site.url)}</a>
<div class="notice">ده لينك شغال على النت، بيفتح من أي متصفح.</div>
</section>`:''}

${progress?`<section class="card">
<h2>وصل لفين</h2>
<div class="small"><b>${esc(progress.stageText)}</b> · خلص ${Number(progress.done||0)} من ${Number(progress.total||0)} بند</div>
${(progress.pieces||[]).map(x=>'<div class="fileitem"><span class="filename">'+(x.art?'✓':'•')+' بند '+Number(x.n)+' — '+esc(x.title)+' · '+esc(x.by)+'<div class="small">'+(x.art?('اتسلّم'+(x.art.deploy&&x.art.deploy.url?' · منشور':'')):'لسه مفتوح')+'</div></span>'+
(x.art&&x.art.deploy&&x.art.deploy.url?'<a class="download" href="'+esc(x.art.deploy.url)+'">افتح الصفحة</a>':'')+
(x.art?'<a class="download" href="/api/piece?id='+encodeURIComponent(x.art.id)+'">تنزيل</a>':'')+'</div>').join('')||'<div class="empty">لسه مفيش تقسيم مسجّل.</div>'}
</section>`:''}

${(team||[]).length?`<section class="card">
<h2>المشرف — مين شغال على إيه دلوقتي</h2>
${team.map(m=>'<div class="fileitem"><span class="filename"><b>'+esc(m.name)+' · #'+esc(m.num)+'</b><div class="small">'+esc(m.cur?m.cur.text:'مش شايل حاجة في المشروع ده')+'</div></span></div>').join('')}
${(suplog||[]).length?'<div class="notice">'+suplog.map(e=>esc(e.line||'')).join(' · ')+'</div>':''}
</section>`:''}

<section class="card">
<h2>أعضاء الفريق — شغالين على إيه دلوقتي</h2>
<div class="members">
${(Array.isArray(team)&&team.length?team:MEMBERS.map(m=>({id:m.id,name:m.name,num:m.num,cur:null}))).map(m=>{
const pic=(MEMBERS.find(x=>x.id===m.id)||{}).pic||'👤';
return '<a class="member" href="/agent?id='+encodeURIComponent(m.id)+'" style="text-decoration:none;color:inherit"><div class="avatar">'+pic+'</div><strong>'+esc(m.name)+'</strong><span>#'+esc(m.num)+'</span><div class="small" id="live-'+esc(m.id)+'" style="margin-top:6px">'+esc(m.cur?m.cur.text:'مش شايل حاجة دلوقتي')+'</div><div class="small" style="margin-top:4px;color:#0f625a;font-weight:800">دوس على الصورة تشوفه شغال دلوقتي ←</div></a>';
}).join('')}
</div>
<div class="notice">افتح أي عضو تشوف شغله لحظة بلحظة.</div>
</section>
<script>
(function(){
const box=document.querySelectorAll('[id^="live-"]');
setInterval(async function(){
try{
const r=await fetch('/api/team/live?project='+encodeURIComponent(${JSON.stringify(id)}),{cache:'no-store'});
if(!r.ok)return;
const d=await r.json();
(d.members||[]).forEach(function(m){
const el=document.getElementById('live-'+m.id);
if(!el)return;
const t=m.now?('شغال على: '+m.now.task):(m.pulse||'مش شايل حاجة دلوقتي');
el.textContent=t+(m.at?' · '+new Date(m.at).toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'}):'');
});
}catch(e){}
},5000);
})();
</script>

<section class="card">
<h2>محادثات المشروع</h2>
<div class="tabs">
<button type="button" class="tab active" data-tab="group">الجروب الجماعي</button>
${MEMBERS.map(m=>'<button type="button" class="tab" data-tab="'+m.id+'">'+esc(m.name)+'</button>').join('')}
</div>

<div id="groupPanel">
<div class="chat" id="groupChat">
${messages.map(bubble).join('')||'<div class="empty">لسه مفيش رسائل في الجروب.</div>'}
</div>
<button type="button" id="jumpBtn" hidden style="margin:7px auto 0;display:block;background:#0f3d3e;color:#fff;border:0;border-radius:999px;padding:7px 14px;font-weight:800;font-family:inherit;font-size:12.5px">نزل لآخر الكلام ↓</button>
<form class="composer" method="post" action="/api/project" id="groupForm">
<input type="hidden" name="id" value="${esc(id)}">
<input type="hidden" name="do" value="say">
<input name="text" id="groupText" placeholder="اكتب اللي عايز تضيفه أو تعدّله في المشروع..." autocomplete="off" required maxlength="500">
<button class="send" type="submit">إرسال</button>
</form>
<div class="notice">المشروع مفتوح دايماً: أي حاجة تكتبها هنا بتفتح جولة شغل جديدة، والشغل القديم بيفضل زي ما هو.</div>
</div>

<div id="privatePanel" hidden>
<div class="small" id="privateTitle"></div>
<div class="chat" id="privateChat">
<div class="empty">اختار عضو لفتح المحادثة الخاصة.</div>
</div>
<form class="composer" id="privateForm">
<input id="privateText" placeholder="اكتب رسالة خاصة..." autocomplete="off" maxlength="500" required>
<button class="send" type="submit">إرسال</button>
</form>
<div class="error" id="privateError"></div>
<div class="notice">المحادثة دي منفصلة عن شات الجروب، ومربوطة بالمشروع والعضو المختار.</div>
</div>
</section>

<section class="card">
<h2>ملخص آخر جولة</h2>
<div class="result" id="finalResult">${esc(result||'لسه مفيش ملخص. أول ما جولة تخلص هيظهر هنا — والمشروع بيفضل مفتوح.')}</div>
</section>

<section class="card">
<h2>ملفات المشروع</h2>
<div id="projectFiles">
${projectFiles.map(f=>{
const u=String(f.url||'');
return '<div class="fileitem"><span class="filename">'+esc(f.name||'ملف')+'</span><a class="download" href="'+esc(u)+'">تنزيل</a></div>';
}).join('')||'<div class="empty">مفيش ملفات مرفقة لحد دلوقتي.</div>'}
</div>
</section>

${p.plan&&p.plan.text?'<section class="card"><h2>خطة المشروع</h2><div class="plan">'+esc(p.plan.text)+'</div><div class="notice">المصدر: '+esc(p.plan.model||'الفريق')+'</div></section>':''}

${Array.isArray(p.opinions)&&p.opinions.length?'<section class="card"><h2>الآراء الخارجية</h2>'+p.opinions.map(o=>'<div class="opinion"><b>'+esc(o.label||'رأي خارجي')+'</b><div>'+esc(o.text||'')+'</div></div>').join('')+'</section>':''}

<div class="notice" style="text-align:center">شركة الذكاء الاصطناعي · مساحة عمل الفريق</div>
</main>

<script>
(function(){
'use strict';
const ID=${JSON.stringify(id)};
const members=${JSON.stringify(MEMBERS.map(m=>({id:m.id,name:m.name,num:m.num})))};
const $=id=>document.getElementById(id);
let current='group';
let groupCount=${messages.length};
let privateMember='';
let privateBusy=false;

function addBubble(box,m){
const el=document.createElement('article');
el.className='bubble'+((m.me||m.who==='محمد')?' mine':'');
const who=document.createElement('div');
who.className='who';
who.textContent=(m.who||'عضو')+(m.num?' · #'+m.num:'');
const body=document.createElement('div');
body.className='message';
if(m.kind==='code'){
const pre=document.createElement('pre');
pre.dir='ltr';
pre.style.cssText='text-align:left;direction:ltr;white-space:pre-wrap;overflow:auto;max-height:280px;font-size:11px;line-height:1.7;background:#0b2b2c;color:#d7f5ee;padding:10px;border-radius:10px;margin:0';
pre.textContent=m.text||'';
body.appendChild(pre);
}else{body.textContent=m.text||'';}
el.append(who,body);
if(m.file&&/\.(png|jpe?g|webp|gif)(\?|$)/i.test(String(m.file))){
const im=document.createElement('img');
im.src=m.file; im.alt='صورة';
im.style.cssText='max-width:100%;border-radius:12px;margin-top:8px';
el.appendChild(im);
}
if(m.file){
const a=document.createElement('a');
a.className='filelink';
a.href=m.file;
a.textContent='تنزيل الملف';
el.appendChild(a);
}
const time=document.createElement('time');
if(m.at){
const d=new Date(Number(m.at));
if(!Number.isNaN(d.getTime()))time.textContent=d.toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'});
}
el.appendChild(time);
box.appendChild(el);
}

function renderGroup(rows){
const box=$('groupChat');
box.replaceChildren();
if(!rows||!rows.length){
const e=document.createElement('div');
e.className='empty';e.textContent='لسه مفيش رسائل في الجروب.';
box.appendChild(e);return;
}
rows.forEach(m=>addBubble(box,m));
box.scrollTop=box.scrollHeight;
}

function switchTab(tab){
current=tab;
document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
$('groupPanel').hidden=tab!=='group';
$('privatePanel').hidden=tab==='group';
if(tab!=='group')openPrivate(tab);
}

document.querySelectorAll('[data-tab]').forEach(b=>{
b.addEventListener('click',()=>switchTab(b.dataset.tab));
});

async function openPrivate(member){
privateMember=member;
const m=members.find(x=>x.id===member);
$('privateTitle').textContent='محادثة خاصة مع '+(m?m.name:member);
$('privateError').textContent='';
$('privateChat').innerHTML='<div class="empty">جاري تحميل المحادثة...</div>';
await loadPrivate();
}

async function loadPrivate(){
if(!privateMember)return;
try{
const r=await fetch('/api/project/private?id='+encodeURIComponent(ID)+'&member='+encodeURIComponent(privateMember),{cache:'no-store'});
const data=await r.json();
if(!r.ok)throw new Error(data.error||'تعذر تحميل المحادثة.');
const box=$('privateChat');
box.replaceChildren();
if(!Array.isArray(data.messages)||!data.messages.length){
const e=document.createElement('div');
e.className='empty';e.textContent='لسه مفيش رسائل خاصة مع العضو ده.';
box.appendChild(e);
}else{
data.messages.forEach(m=>addBubble(box,m));
}
box.scrollTop=box.scrollHeight;
}catch(e){
$('privateError').textContent=e.message||'مشكلة في الاتصال.';
}
}

$('privateForm').addEventListener('submit',async e=>{
e.preventDefault();
if(privateBusy||!privateMember)return;
const input=$('privateText');
const text=input.value.trim();
if(!text)return;
privateBusy=true;
$('privateError').textContent='';
const btn=$('privateForm').querySelector('button');
btn.disabled=true;
try{
const r=await fetch('/api/project/private',{
method:'POST',
headers:{'content-type':'application/json'},
body:JSON.stringify({projectId:ID,member:privateMember,text})
});
const data=await r.json();
if(!r.ok)throw new Error(data.error||'الرسالة لم تصل.');
input.value='';
const box=$('privateChat');
box.replaceChildren();
(data.messages||[]).forEach(m=>addBubble(box,m));
box.scrollTop=box.scrollHeight;
}catch(err){
$('privateError').textContent=err.message||'مشكلة في الاتصال.';
}finally{
privateBusy=false;
btn.disabled=false;
}
});

// الشات ميقفزش لتحت وهو بيقرا: بنمسك آخر مكان هو واقف فيه
var chatStick=true;
(function(){
var el=document.getElementById('groupChat'), jb=document.getElementById('jumpBtn');
if(!el) return;
function show(on){ if(jb) jb.hidden=!on; }
el.addEventListener('scroll',function(){ var d=el.scrollHeight-el.scrollTop-el.clientHeight; chatStick=d<70; show(!chatStick); });
el.addEventListener('touchstart',function(){ chatStick=false; show(true); },{passive:true});
el.addEventListener('wheel',function(){ chatStick=false; show(true); },{passive:true});
if(jb) jb.addEventListener('click',function(){ el.scrollTop=el.scrollHeight; chatStick=true; show(false); });
})();

async function pollGroup(){
try{
const r=await fetch('/api/project/live?id='+encodeURIComponent(ID)+'&n='+groupCount,{cache:'no-store'});
if(!r.ok)return;
const data=await r.json();
if(Array.isArray(data.msgs)&&data.msgs.length){
const box=$('groupChat');
const empty=box.querySelector('.empty');
if(empty)empty.remove();
data.msgs.forEach(m=>addBubble(box,m));
groupCount=Number(data.total)||groupCount+data.msgs.length;
if(chatStick) box.scrollTop=box.scrollHeight;
}
if(data.stage){
const active=Number(data.stageIndex);
if(Number.isInteger(active)){
document.querySelectorAll('.stage').forEach((el,i)=>{
el.className='stage'+(i<active?' done':i===active?' active':'');
});
}
}
if(data.status){
$('projectStatus').textContent=data.status==='running'?'شغال دلوقتي':'مفتوح للتطوير';
}
if(typeof data.result==='string'&&data.result.trim()){
$('finalResult').textContent=data.result;
}
}catch(e){}
}

$('groupForm').addEventListener('submit',async function(e){
e.preventDefault();
const input=$('groupText');
const text=input.value.trim();
if(!text)return;
const btn=this.querySelector('button');
if(btn)btn.disabled=true;
try{
const fd=new FormData();
fd.append('id',ID);
fd.append('do','say');
fd.append('text',text);
const r=await fetch('/api/project',{method:'POST',body:fd,redirect:'follow'});
if(!r.ok)throw new Error('مش قادر أبعت الرسالة.');
input.value='';
await pollGroup();
}catch(err){
const box=$('groupChat');
if(box){const w=document.createElement('div');w.className='error';w.textContent=err.message||'مشكلة في الاتصال.';box.appendChild(w);box.scrollTop=box.scrollHeight;}
}
if(btn)btn.disabled=false;
});

setInterval(pollGroup,2500);
})();
</script>
</body>
</html>`;
}

