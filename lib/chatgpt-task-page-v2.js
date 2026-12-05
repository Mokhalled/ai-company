// كود كتبه ChatGPT (حساب مجاني) — صفحة المهمة. مش منشور على /task لسه؛ بيتجرب على /task2.
export const CHATGPT_TASK_PAGE = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0f3d3e">
<title>تفاصيل المهمة | شركة الذكاء الاصطناعي</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f4f6f8;color:#17212b;font-family:"Segoe UI",Tahoma,Arial,sans-serif;line-height:1.8}
a{color:#0f625a;text-decoration:none}
button,input{font:inherit}
.wrap{width:100%;max-width:760px;margin:auto;padding:14px 13px 50px}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:10px}
.brand{font-weight:900;color:#0f3d3e;font-size:16px}
.back{font-size:13px;font-weight:700}
.card{background:#fff;border:1px solid #e6e9f0;border-radius:16px;padding:15px;margin-bottom:12px;box-shadow:0 2px 8px #10203008}
.eyebrow{font-size:11px;color:#8993a0;font-weight:700}
h1{font-size:21px;line-height:1.6;margin:5px 0 10px;color:#0f3d3e;overflow-wrap:anywhere}
h2{font-size:15px;margin:0 0 12px;color:#0f3d3e}
.meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.badge{border-radius:30px;padding:4px 11px;font-size:11px;font-weight:800;background:#eef1f6;color:#566273}
.badge.running{background:#e5f2ef;color:#0f625a}
.badge.done{background:#e5f4e9;color:#176b38}
.badge.failed{background:#fce9e7;color:#a33128}
.taskid{font-size:11px;color:#929ba6;direction:ltr}
.stages{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:15px}
.stage{min-width:0;text-align:center}
.stage .line{height:5px;background:#e8ebef;border-radius:10px;margin-bottom:7px}
.stage.done .line{background:#0f625a}
.stage.active .line{background:#f5c05a}
.stage span{font-size:10px;color:#929ba6;white-space:nowrap}
.stage.active span{color:#0f3d3e;font-weight:900}
.stage.done span{color:#0f625a}
.messages{display:flex;flex-direction:column;gap:9px;max-height:470px;overflow:auto}
.message{max-width:94%;padding:10px 12px;border:1px solid #e8ebef;border-right:3px solid #0f625a;border-radius:13px;background:#fafbfc;overflow-wrap:anywhere}
.message.me{align-self:flex-start;background:#0f3d3e;color:white;border:0;border-radius:13px 13px 3px 13px}
.message .author{font-size:11px;font-weight:900;color:#0f625a;margin-bottom:4px}
.message.me .author{color:#f5c05a}
.message .body{font-size:13px;white-space:pre-wrap}
.message time{display:block;font-size:10px;color:#9aa4ae;margin-top:5px}
.message.me time{color:#c2d5d0}
.empty{text-align:center;color:#929ba6;padding:20px 8px;font-size:12px;background:#f8f9fb;border-radius:10px}
.result{white-space:pre-wrap;overflow-wrap:anywhere;background:#f8faf9;border:1px solid #e7eeeb;border-right:3px solid #0f625a;border-radius:12px;padding:14px;font-size:14px;line-height:2}
.files{display:flex;flex-direction:column;gap:8px}
.file{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fafbfc;border:1px solid #e8ebef;border-radius:11px;padding:10px}
.filename{font-size:12px;font-weight:700;overflow-wrap:anywhere;min-width:0}
.download{background:#0f3d3e;color:#f5c05a;border-radius:9px;padding:7px 12px;font-size:11px;font-weight:800;white-space:nowrap}
.project-link{display:block;text-align:center;padding:11px;background:#0f3d3e;color:#f5c05a;border-radius:11px;font-weight:800;font-size:13px;margin-top:12px}
.error{padding:20px;text-align:center;color:#a33128;background:#fff;border-radius:13px}
.retry{margin-top:10px;background:#0f3d3e;color:white;border:0;border-radius:9px;padding:9px 16px}
.footer{text-align:center;font-size:10px;color:#9aa4ae;margin-top:22px}
@media(max-width:380px){.stage span{font-size:9px}.card{padding:12px}h1{font-size:18px}}
</style>
</head>
<body>
<main class="wrap">
<header class="top">
<div class="brand">شركة الذكاء الاصطناعي</div>
<a class="back" href="/">← الرئيسية</a>
</header>

<div id="loading" class="card empty">جاري تحميل المهمة...</div>
<div id="error" class="error" hidden>
<div id="errorText">حصلت مشكلة في تحميل المهمة.</div>
<button class="retry" id="retry">حاول تاني</button>
</div>

<div id="content" hidden>
<section class="card">
<div class="eyebrow">تفاصيل المهمة</div>
<h1 id="title"></h1>
<div class="meta">
<span class="badge" id="status"></span>
<span class="taskid" id="taskid"></span>
</div>
<div class="stages" id="stages">
<div class="stage"><div class="line"></div><span>الاجتماع</span></div>
<div class="stage"><div class="line"></div><span>التقسيم</span></div>
<div class="stage"><div class="line"></div><span>التنفيذ</span></div>
<div class="stage"><div class="line"></div><span>المراجعة</span></div>
<div class="stage"><div class="line"></div><span>النتيجة</span></div>
</div>
</section>

<section class="card">
<h2>مناقشة الفريق</h2>
<div class="messages" id="messages"></div>
</section>

<section class="card">
<h2>النتيجة النهائية</h2>
<div class="result" id="result">النتيجة هتظهر هنا بعد انتهاء التنفيذ.</div>
</section>

<section class="card">
<h2>ملفات المهمة</h2>
<div class="files" id="files"></div>
</section>

<a id="projectLink" class="project-link" href="#" hidden>افتح الاجتماع والمشروع والشات الخاص ←</a>
</div>

<div class="footer">شركة الذكاء الاصطناعي · مساحة عمل الفريق</div>
</main>

<script>
(function(){
'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const id=params.get('id')||'';
let timer=null;
let lastData=null;

function safeUrl(value){
try{
const u=new URL(value,location.origin);
if(u.protocol!=='https:'&&u.protocol!=='http:')return '';
return u.href;
}catch(e){return '';}
}

function date(value){
if(!value)return '';
const d=new Date(value);
if(Number.isNaN(d.getTime()))return '';
return d.toLocaleString('en-GB',{timeZone:'Africa/Cairo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
}

function stageIndex(value,status){
const s=String(value||'').toLowerCase();
if(status==='done'||status==='completed'||s==='done')return 4;
if(s==='final')return 4;
if(s.indexOf('review')===0)return 3;
if(s.indexOf('work')===0||s.indexOf('piece')===0)return 2;
if(s==='split')return 1;
return 0;
}

function renderStage(value,status){
const index=stageIndex(value,status);
const items=$('stages').children;
Array.from(items).forEach((el,i)=>{
el.className='stage'+(i<index?' done':i===index?' active':'');
});
}

function statusInfo(value){
const s=String(value||'running').toLowerCase();
if(['done','completed','خلص','مكتملة'].includes(s))return ['مكتملة','done'];
if(['error','failed','وقف','فشلت'].includes(s))return ['متوقفة','failed'];
if(['pending','waiting','قيد الانتظار'].includes(s))return ['في الانتظار',''];
return ['جاري التنفيذ','running'];
}

function renderMessages(rows){
const box=$('messages');
box.replaceChildren();
if(!Array.isArray(rows)||!rows.length){
const e=document.createElement('div');
e.className='empty';
e.textContent='لسه مفيش رسائل مسجلة في المهمة.';
box.appendChild(e);
return;
}
rows.forEach(m=>{
const el=document.createElement('article');
el.className='message';
const author=document.createElement('div');
author.className='author';
author.textContent=m.author||'عضو الفريق';
const body=document.createElement('div');
body.className='body';
body.textContent=m.text||'';
el.append(author,body);
const time=document.createElement('time');
time.textContent=date(m.at);
if(time.textContent)el.appendChild(time);
box.appendChild(el);
});
}

function renderFiles(rows){
const box=$('files');
box.replaceChildren();
if(!Array.isArray(rows)||!rows.length){
const e=document.createElement('div');
e.className='empty';
e.textContent='مفيش ملفات مرفقة لحد دلوقتي.';
box.appendChild(e);
return;
}
rows.forEach(f=>{
const url=safeUrl(f.url);
if(!url)return;
const row=document.createElement('div');
row.className='file';
const name=document.createElement('div');
name.className='filename';
name.textContent=f.name||'ملف بدون اسم';
const a=document.createElement('a');
a.className='download';
a.href=url;
a.textContent='تنزيل';
a.target='_blank';
a.rel='noopener noreferrer';
row.append(name,a);
box.appendChild(row);
});
if(!box.children.length){
const e=document.createElement('div');
e.className='empty';
e.textContent='مفيش ملفات صالحة للتنزيل.';
box.appendChild(e);
}
}

function render(data){
lastData=data;
$('title').textContent=data.title||'مهمة بدون عنوان';
$('taskid').textContent='ID: '+id;
const info=statusInfo(data.status);
$('status').textContent=info[0];
$('status').className='badge '+info[1];
renderStage(data.stage,data.status);
renderMessages(data.messages);
$('result').textContent=data.result_text||'النتيجة هتظهر هنا بعد انتهاء التنفيذ.';
renderFiles(data.files);
if(data.project_url){
$('projectLink').href=safeUrl(data.project_url)||'#';
$('projectLink').hidden=false;
}
$('loading').hidden=true;
$('error').hidden=true;
$('content').hidden=false;
}

function showError(msg){
$('loading').hidden=true;
$('content').hidden=true;
$('error').hidden=false;
$('errorText').textContent=msg;
}

async function load(){
if(!id.trim()){
showError('رقم المهمة مش موجود في الرابط.');
return;
}
try{
const r=await fetch('/api/task?id='+encodeURIComponent(id),{
cache:'no-store',
headers:{Accept:'application/json'}
});
const data=await r.json().catch(()=>({}));
if(!r.ok)throw new Error(data.error||(r.status===404?'المهمة مش موجودة.':'تعذر تحميل المهمة.'));
if(!data||typeof data!=='object')throw new Error('بيانات المهمة غير صالحة.');
render(data);
const info=statusInfo(data.status);
if(info[1]==='running'){
if(!timer)timer=setInterval(load,4000);
}else if(timer){clearInterval(timer);timer=null;}
}catch(e){
showError(e.message||'حصل خطأ في الاتصال.');
}
}
$('retry').addEventListener('click',load);
load();
})();
</script>
</body>
</html>`;
