// مذاكرة — نسخة مراجعة على استضافتنا. المادة والملفات لمحمد؛ الصوت بيتشغل من موقعه الأصلي.
import { SUBJECTS } from './data.js';

const ORIGIN = 'https://mudhakra-study.pages.dev/';

const page = () => `<!doctype html>
<html lang="ar" dir="rtl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#0f3d3e">
<title>مذاكرة — نسخة مراجعة</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f5f7f9;color:#12202a;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;line-height:1.8;-webkit-text-size-adjust:100%}
main{max-width:760px;margin:0 auto;padding:16px 14px 70px}
.top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.brand{font-weight:900;color:#0f3d3e;font-size:15px}
.back{background:#fff;border:1px solid #dbe3e8;border-radius:11px;padding:7px 12px;color:#0f3d3e;text-decoration:none;font-weight:800;font-size:13px}
h1{font-size:21px;margin:0 0 4px}
h2{font-size:16px;margin:0 0 6px}
.sub{color:#5b6b7a;font-size:13px;margin:0 0 14px}
.card{background:#fff;border:1px solid #e3e9ef;border-radius:16px;padding:14px;margin-bottom:12px}
.grid{display:grid;gap:10px}
a.item{display:block;text-decoration:none;color:inherit;background:#fff;border:1px solid #e3e9ef;border-radius:15px;padding:13px 14px}
a.item:active{background:#f0f7f5}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.nm{font-weight:900;font-size:15.5px}
.meta{color:#64748b;font-size:12.5px;margin-top:3px}
.pill{background:#eef6f4;border:1px solid #d3e8e3;color:#0f625a;border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:800;white-space:nowrap}
.pill.grey{background:#f1f5f9;border-color:#dde5ec;color:#475569}
.audio{background:#fafcfe;border:1px solid #e6edf3;border-radius:13px;padding:10px;margin-top:9px}
.audio .lb{font-weight:800;font-size:13.5px;margin-bottom:6px;display:flex;justify-content:space-between;gap:8px}
audio{width:100%;height:38px}
.note{background:#fff8f1;border:1px solid #f3dcc4;border-radius:12px;padding:10px 12px;font-size:12.5px;color:#7a4a11;margin-top:10px}
.wait{text-align:center;padding:26px 14px}
.wait .big{font-size:34px;margin-bottom:6px}
.btn{display:inline-block;background:#0f3d3e;color:#fff;text-decoration:none;border-radius:12px;padding:11px 16px;font-weight:900;font-size:13.5px;margin-top:10px}
.foot{color:#94a3b8;font-size:11.5px;text-align:center;margin-top:14px}
</style></head>
<body><main>
<div class="top"><span class="brand">مذاكرة · نسخة مراجعة</span><span id="nav"></span></div>
<div id="app"></div>
<div class="foot">نسخة تجريبية من فريق شركة الذكاء الاصطناعي للمراجعة · المادة والملفات لمحمد · الصوت بيتشغل من موقعه الأصلي</div>
</main>
<script>
var SUBJECTS = ${JSON.stringify(SUBJECTS)};
var ORIGIN = ${JSON.stringify(ORIGIN)};
var app = document.getElementById('app'), nav = document.getElementById('nav');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function dur(sec){sec=Number(sec||0); if(!sec) return ''; var m=Math.round(sec/60); return m>=60? (Math.floor(m/60)+' س '+(m%60)+' د') : (m+' دقيقة');}
function subj(id){for(var i=0;i<SUBJECTS.length;i++) if(SUBJECTS[i].id===id) return SUBJECTS[i]; return null;}
function lecCount(s){return (s.lecs||[]).length;}
function home(){
  nav.innerHTML='';
  var total=0; SUBJECTS.forEach(function(s){total+=lecCount(s);});
  var h='<h1>المواد</h1><p class="sub">'+SUBJECTS.length+' مواد · '+total+' محاضرة مسجّلة · اختار المادة وبعدها المحاضرة، وتلاقي التسجيل المفصّل والمختصر وصفحات المحاضرة.</p><div class="grid">';
  SUBJECTS.forEach(function(s){
    var n=lecCount(s);
    h+='<a class="item" href="#/s/'+esc(s.id)+'"><div class="row"><span class="nm">'+esc(s.name)+'</span><span class="pill '+(n?'':'grey')+'">'+(n? n+' محاضرة':'لسه مفيش محاضرات')+'</span></div><div class="meta">'+esc(s.lecturer||'')+(s.pages?(' · '+s.pages+' صفحة'):'')+'</div></a>';
  });
  h+='</div><div class="card" style="margin-top:12px"><div class="row"><span class="nm">أسئلة الامتحانات</span><a class="pill" href="#/q/">افتح</a></div><div class="meta">الأسئلة بتيجي من امتحانات سابقة بس، مفيش سؤال بيتألف.</div></div>';
  app.innerHTML=h;
}
function subject(id){
  var s=subj(id); if(!s) return home();
  nav.innerHTML='<a class="back" href="#/">المواد ←</a>';
  var h='<h1>'+esc(s.name)+'</h1><p class="sub">'+esc(s.lecturer||'')+(s.pages?(' · '+s.pages+' صفحة'):'')+'</p><div class="grid">';
  var lecs=s.lecs||[];
  if(!lecs.length){ h+='<div class="card"><div class="wait"><div class="big">🎧</div><div>المحاضرات المسجّلة للمادة دي لسه موصلة.</div></div></div>'; }
  lecs.forEach(function(l,i){
    var auds=l.audios||[];
    var d=auds.map(function(a){return dur(a.dur);}).filter(Boolean).join(' · ');
    h+='<a class="item" href="#/l/'+esc(s.id)+'/'+i+'"><div class="row"><span class="nm">'+esc(l.n||('محاضرة '+(i+1)))+'</span><span class="pill">'+auds.length+' تسجيل</span></div><div class="meta">'+(l.pages?esc(l.pages)+' · ':'')+esc(d)+'</div></a>';
  });
  h+='</div>';
  if(s.audios&&s.audios.length){
    h+='<div class="card" style="margin-top:12px"><h2>تسجيلات المادة كاملة</h2>';
    s.audios.forEach(function(a){ h+='<div class="audio"><div class="lb"><span>'+esc(a.label)+'</span><span class="meta">'+dur(a.dur)+'</span></div><audio controls preload="none" src="'+esc(ORIGIN+a.src)+'"></audio></div>'; });
    h+='</div>';
  }
  if(s.pdf){ h+='<div class="card"><h2>الكتاب</h2><a class="btn" target="_blank" rel="noopener" href="'+esc(ORIGIN+s.pdf)+'">افتح PDF</a></div>'; }
  if(s.note){ h+='<div class="note">'+esc(s.note)+'</div>'; }
  h+='<div class="card" style="margin-top:12px"><div class="row"><span class="nm">أسئلة الامتحانات</span><a class="pill" href="#/q/'+esc(s.id)+'">افتح</a></div><div class="meta">من امتحانات سابقة بس.</div></div>';
  app.innerHTML=h;
}
function lecture(id,i){
  var s=subj(id); if(!s) return home();
  var l=(s.lecs||[])[Number(i)]; if(!l) return subject(id);
  nav.innerHTML='<a class="back" href="#/s/'+esc(s.id)+'">'+esc(s.name)+' ←</a>';
  var h='<h1>'+esc(l.n||('محاضرة '+(Number(i)+1)))+'</h1><p class="sub">'+esc(s.name)+(l.pages?(' · '+esc(l.pages)):'')+'</p>';
  (l.audios||[]).forEach(function(a){
    h+='<div class="card"><div class="lb"><b>'+esc(a.label)+'</b><span class="pill">'+dur(a.dur)+'</span></div><audio controls preload="none" src="'+esc(ORIGIN+a.src)+'"></audio></div>';
  });
  if(!(l.audios||[]).length){ h+='<div class="card"><div class="wait"><div class="big">🎧</div><div>تسجيل المحاضرة دي لسه موصل.</div></div></div>'; }
  h+='<div class="card"><div class="row"><span class="nm">أسئلة على المحاضرة</span><a class="pill" href="#/q/'+esc(s.id)+'">افتح</a></div><div class="meta">الأسئلة بتتسحب من امتحانات سابقة، مفيش سؤال بيتألف.</div></div>';
  if(s.pdf){ h+='<div class="card"><a class="btn" target="_blank" rel="noopener" href="'+esc(ORIGIN+s.pdf)+'">افتح كتاب المادة (PDF)</a></div>'; }
  app.innerHTML=h;
}
function questions(id){
  var s=id?subj(id):null;
  nav.innerHTML='<a class="back" href="'+(s?('#/s/'+esc(s.id)):'#/')+'">'+(s?esc(s.name):'المواد')+' ←</a>';
  app.innerHTML='<h1>أسئلة الامتحانات'+(s?(' — '+esc(s.name)):'')+'</h1>'+
    '<div class="card"><div class="wait"><div class="big">📝</div><div style="font-weight:900;margin-bottom:6px">الأسئلة لسه موصلة</div><div style="color:#5b6b7a;font-size:13.5px">الشاشة جاهزة، والأسئلة بتتحط هنا أول ما توصل من امتحانات سابقة. قاعدة ثابتة: مفيش سؤال بيتألف — كل سؤال لازم يكون من ورقة امتحان حقيقية.</div><a class="btn" href="#/">رجوع للمواد</a></div></div>';
}
function route(){
  var h=(location.hash||'#/');
  if(h.charAt(0)==='#') h=h.slice(1);
  if(h.charAt(0)==='/') h=h.slice(1);
  var p=h.split('/').filter(function(x){return x!=='';});
  if(!p.length) return home();
  if(p[0]==='s') return subject(p[1]);
  if(p[0]==='l') return lecture(p[1],p[2]);
  if(p[0]==='q') return questions(p[1]);
  return home();
}
window.addEventListener('hashchange',route);
route();
</script>
</body></html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return new Response(JSON.stringify({ ok: true, subjects: SUBJECTS.length }), { headers: { 'content-type': 'application/json' } });
    return new Response(page(), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  },
};
