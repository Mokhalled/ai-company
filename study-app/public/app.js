(function(){
var $=function(i){return document.getElementById(i)};
pdfjsLib.GlobalWorkerOptions.workerSrc="pdfjs/pdf.worker.min.js";
var CROPS={banking:.19,commercial:.17,conflict:.16,enforcement:.15},UNS={"banking": [35, 46, 73, 85, 89, 90], "commercial": [], "conflict": [218, 221, 223, 224], "enforcement": []},FULL=false;try{FULL=localStorage.getItem("mz.full")==="1"}catch(e){}function cropC(k){if(FULL||typeof cur==="undefined"||!cur||!CROPS[cur.id])return 0;if(k&&UNS[cur.id]&&UNS[cur.id].indexOf(k)>=0)return 0;return CROPS[cur.id]}function cropF(k){return 1-2*cropC(k)}var S=window.SUBJECTS,cur=null,doc=null,page=1,scale=1,rend=null,pending=null;
function addEx(h,k){var E=window.EXCL&&cur&&window.EXCL[cur.id];if(!E)return;
 E.r.forEach(function(a){if(k<a[0]||k>a[2])return;var y0=k===a[0]?a[1]:0,y1=k===a[2]?a[3]:1;y0=Math.max(y0,.075);y1=Math.min(y1,.905);if(y1<=y0)return;
  var d=document.createElement("div");d.className="exl";d.style.left=(((E.x-cropC(k))/cropF(k))*100)+"%";d.style.top=(y0*100)+"%";d.style.height=((y1-y0)*100)+"%";h.appendChild(d)})}
function addEx(h,k){var E=window.EXCL&&cur&&window.EXCL[cur.id];if(!E)return;
 E.r.forEach(function(a){if(k<a[0]||k>a[2])return;var y0=k===a[0]?a[1]:0,y1=k===a[2]?a[3]:1;y0=Math.max(y0,.075);y1=Math.min(y1,.905);if(y1<=y0)return;
  var d=document.createElement("div");d.className="exl";d.style.left=(((E.x-cropC(k))/cropF(k))*100)+"%";d.style.top=(y0*100)+"%";d.style.height=((y1-y0)*100)+"%";h.appendChild(d)})}
function lecMenu(){var m=$("lecm");if(!m){m=document.createElement("div");m.id="lecm";m.hidden=true;document.body.appendChild(m);document.addEventListener("click",function(e){var t=$("tog");if(!m.hidden&&!m.contains(e.target)&&e.target!==t)m.hidden=true})}
 var s=cur;m.innerHTML="";if(!s||!s.lecs){m.hidden=true;return m}
 var h=document.createElement("div");h.className="lh";h.textContent="محاضرات "+s.name;m.appendChild(h);
 s.lecs.forEach(function(L,i){var r=document.createElement("div");r.className="lr"+(L.audios?"":" off");var n=document.createElement("b");n.textContent=L.n;r.appendChild(n);
  if(!L.audios){var q=document.createElement("span");q.textContent="قريبًا";r.appendChild(q)}else{var c=document.createElement("div");c.className="lc";
   L.audios.forEach(function(x,j){var b=document.createElement("button");b.textContent=x.label;if(i===lec&&j===ver)b.className="on";b.onclick=function(){m.hidden=true;if(i===lec&&j===ver)return;saveT();lec=i;ver=j;initAudio(s)};c.appendChild(b)});if(L.pend)L.pend.forEach(function(x){var b=document.createElement("button");b.textContent=x.label+" (لسه بيتجهز)";b.disabled=true;b.className="pend";c.appendChild(b)});r.appendChild(c)}
  m.appendChild(r)});return m}
window.__lecMenu=lecMenu;function initLecBtn(s){if(window.__fsvis)window.__fsvis(s);var t=$("tog");t.hidden=!(s&&s.lecs);t.textContent="المحاضرات \u25BE";$("lecm")&&($("lecm").hidden=true)}
function save(k,v){try{localStorage.setItem("mz."+k,v)}catch(e){}}function load(k){try{return localStorage.getItem("mz."+k)}catch(e){return null}}
var list=$("list");
var TEACH={usul:["د. ذكي زيدان","#2f6b4a"],tax:["د. عبد الهادي مقبل · د. حسني عبد النبي","#a33a3a"],commercial:["الكتاب لـ د. حسين فتحي","#3a5ea3"],banking:["د. طارق هنداوي","#8a5aa3"],conflict:["د. بليغ حمدي · د. جمال الكردي","#c9a24a"],enforcement:["د. أحمد صدقي · محمد إدريس","#53636f"],bankruptcy:["د. حسين عثمان","#9a948c"]};
function mk(cls,t,sub,color){var b=document.createElement(cls==="card off"?"div":"button");b.className=cls;b.innerHTML="<i class=tb><svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='#fff' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12'/></svg></i><b></b><span></span>";b.children[1].textContent=t;b.children[2].textContent=sub;if(color)b.style.setProperty("--c",color);list.appendChild(b);return b}

var byId={};S.forEach(function(s){byId[s.id]=s});
["usul","tax","conflict","enforcement"].forEach(function(id){var s=byId[id];if(!s)return;var t=TEACH[id]||["",""];mk("card",s.name,t[0].indexOf(" · ")>0?t[0].split(" · ")[0]+"…":t[0],t[1]).onclick=function(){fromLib=false;openSub(s)}});

var fromC=false,cs=document.createElement("div");cs.id="csplit";cs.hidden=true;cs.style.cssText="padding:12px";$("home").parentNode.insertBefore(cs,$("home").nextSibling);
function sec(h,color){var d=document.createElement("div");d.style.cssText="margin:6px 0 14px";var t=document.createElement("div");t.textContent=h;t.style.cssText="font-weight:700;font-size:17px;margin:0 4px 8px;color:"+color;d.appendChild(t);cs.appendChild(d);return d}
function row(d,t,sub,color,fn){var b=document.createElement(fn?"button":"div");b.className=fn?"card":"card off";b.innerHTML="<b></b><span></span>";b.firstChild.textContent=t;b.lastChild.textContent=sub;b.style.setProperty("--c",color);if(fn)b.onclick=fn;d.appendChild(b)}
var cc=mk("card","القانون التجاري","د. حسين عثمان…","#3a5ea3");
cc.onclick=function(){fromLib=false;openC()};list.insertBefore(cc,list.children[2]);
function openC(){$("title").dataset.sub="";fromC=false;cs.hidden=false;$("home").hidden=true;$("back").hidden=false;$("title").textContent="القانون التجاري";
 if(!cs.firstChild){var a=sec("د. حسين عثمان","#3a5ea3");row(a,"الإفلاس وإعادة الهيكلة والصلح الواقي","الكتاب متاح في التطبيق","#9a948c",function(){fromC=true;cs.hidden=true;openSub(byId.bankruptcy)});row(a,"الأوراق التجارية","الكتاب المرفوع في التطبيق (مكتوب عليه: د. حسين فتحي)","#3a5ea3",function(){fromC=true;cs.hidden=true;openSub(byId.commercial)});
 var b=sec("د. طارق هنداوي","#8a5aa3");row(b,"العمليات المصرفية","الأسابيع ١ – ٥","#8a5aa3",function(){fromC=true;cs.hidden=true;openSub(byId.banking)})}}

window.__lh=function(){lecs.hidden=true};var lib=$("lib"),fromLib=false,bnav=$("bnav"),hero=$("hero");
function goHome(){lecs.hidden=true;$("title").dataset.sub="أهلاً، محمد";cs.hidden=true;lib.hidden=true;$("reports").hidden=true;$("reader").hidden=true;$("home").hidden=false;$("back").hidden=true;$("title").textContent="مذاكرة"}
function lecInfo(){var o=null;try{o=JSON.parse(load("lastl")||"null")}catch(e){}var s=o&&byId[o.id];if(!s||!s.lecs||!s.lecs[o.lec]||!s.lecs[o.lec].audios||!s.lecs[o.lec].audios[o.ver])return null;return{s:s,i:o.lec,j:o.ver,L:s.lecs[o.lec],v:s.lecs[o.lec].audios[o.ver]}}
function selectLec(s,i,j){fromLib=false;fromC=false;openSub(s);if(!(pc===s&&a.src&&i===lec&&j===ver)){saveT();lec=i;ver=j;initAudio(s)}}
function renderHero(){var id=load("last"),s=id&&byId[id],fresh=false,li=lecInfo();hero.hidden=false;
 if(li&&(!id||li.s.id===id)){hero.innerHTML="<small>كمّل من آخر مكان وقفت فيه</small><b></b><span></span><button>كمّل مذاكرتك</button>";hero.children[1].textContent=li.s.name;var tt=parseFloat(load("t."+li.v.key)||"0");hero.children[2].textContent=li.L.n+" · "+li.v.label+(tt>0?" · وقفت عند "+fmt(tt):"");hero.lastChild.onclick=function(){selectLec(li.s,li.i,li.j)};return}
 if(!s){id="usul";s=byId.usul;fresh=true}if(!s){hero.hidden=true;return}var pg=fresh?null:load("p."+id);hero.innerHTML="<small>"+(fresh?"ابدأ من أول مادة":"كمّل من آخر مكان وقفت فيه")+"</small><b></b><span></span><button>"+(fresh?"ابدأ المذاكرة":"كمّل مذاكرتك")+"</button>";hero.children[1].textContent=s.name;hero.children[2].textContent=fresh?"د. ذكي زيدان":(pg?"آخر صفحة: "+pg+" (ترتيب الـPDF)":"");hero.lastChild.onclick=function(){fromLib=false;fromC=(id==="commercial"||id==="banking");openSub(s)}}
function lrow(host,t,sub,color,fn,off){var b=document.createElement(off?"div":"button");b.className="li"+(off?" off":"");b.style.setProperty("--c",color);b.innerHTML="<svg class=bi viewBox='0 0 24 24' width=22 height=22 fill=none stroke=currentColor stroke-width=1.8 stroke-linecap=round stroke-linejoin=round><path d='"+(off?"M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3":"M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12")+"'/></svg><div class=lt><b></b><small></small></div>"+(off?"":"<em>\u2039</em>");b.children[1].children[0].textContent=t;b.children[1].children[1].textContent=sub;if(fn)b.onclick=fn;host.appendChild(b)}

var lecs=document.createElement("section");lecs.id="lecs";lecs.hidden=true;$("home").parentNode.insertBefore(lecs,$("home").nextSibling);
function openLecs(){cs.hidden=true;lib.hidden=true;$("reports").hidden=true;$("reader").hidden=true;$("home").hidden=true;lecs.hidden=false;$("back").hidden=true;$("title").dataset.sub="كل التسجيلات";$("title").textContent="المحاضرات";lecs.innerHTML="";
 SUBJECTS.forEach(function(s){if(!s.lecs)return;var h=document.createElement("div");h.className="lsec";h.textContent=s.name+" · "+(TEACH[s.id]||[""])[0];lecs.appendChild(h);
  s.lecs.forEach(function(L,i){var on=!!L.audios,d=document.createElement(on?"button":"div");d.className="lcard"+(on?"":" dis");d.innerHTML="<div class=ln></div><div class=lt><b></b><small></small></div>"+(on?"<svg viewBox='0 0 24 24' width=18 height=18 fill=currentColor><path d='M8 5v14l11-7z'/></svg>":"<span class=soon>قريبًا</span>");d.children[0].textContent=["١","٢","٣","٤","٥","٦","٧","٨","٩"][i]||i+1;d.children[1].children[0].textContent=L.n;d.children[1].children[1].textContent=on?L.audios.map(function(x){return x.label}).join(" + ")+(L.pend?" · "+L.pend.map(function(x){return x.label}).join(" + ")+" لسه بيتجهز":""):"";if(on)d.onclick=function(){selectLec(s,i,L.def!=null?L.def:0)};lecs.appendChild(d)})})}
var mini=document.createElement("div");mini.id="mini";mini.hidden=true;mini.innerHTML="<button id=mpl aria-label='تشغيل'></button><div id=mtx><b></b><span></span><i><u></u></i></div>";document.body.appendChild(mini);
$("mpl").onclick=function(e){e.stopPropagation();if(a.paused)a.play().catch(function(){});else a.pause()};
$("mtx").onclick=function(){if(pc){fromLib=false;fromC=false;openSub(pc)}};
function updMini(){var show=false;mini.hidden=!show;document.body.classList.toggle("hm",show);if(!show)return;
 var L=pc.lecs&&pc.lecs[lec],v=vers(pc)[ver];mini.querySelector("b").textContent=pc.name+(L?" · "+L.n:"");mini.querySelector("span").textContent=(v?v.label:"")+" · "+fmt(a.currentTime)+" / "+fmt(isFinite(a.duration)?a.duration:(v&&v.dur));
 mini.querySelector("u").style.width=(isFinite(a.duration)&&a.duration>0?a.currentTime/a.duration*100:0)+"%";$("mpl").innerHTML=a.paused?"<svg viewBox='0 0 24 24' width=22 height=22 fill=currentColor><path d='M8 5v14l11-7z'/></svg>":"<svg viewBox='0 0 24 24' width=22 height=22 fill=currentColor><path d='M7 5h4v14H7zM13 5h4v14h-4z'/></svg>"}
var libF="all";
function openLib(){lecs.hidden=true;$("title").dataset.sub="كتب كل مادة";cs.hidden=true;$("reports").hidden=true;$("reader").hidden=true;$("home").hidden=true;lib.hidden=false;$("back").hidden=true;$("title").textContent="المكتبة";lib.innerHTML="";
 var ch=document.createElement("div");ch.className="chips";[["all","الكل"],["books","كتب"],["aud","تسجيلات"]].forEach(function(x){var b=document.createElement("button");b.textContent=x[1];b.className=libF===x[0]?"on":"";b.onclick=function(){libF=x[0];openLib()};ch.appendChild(b)});lib.appendChild(ch);
 function open(s){return function(){fromLib=true;fromC=false;openSub(s)}}
 function sech(t){var d=document.createElement("div");d.className="lsec";d.textContent=t;lib.appendChild(d)}
 function prof(n,part,color){var d=document.createElement("div");d.className="prow";d.style.setProperty("--c",color);d.innerHTML="<div class=av></div><div><b></b><small></small></div>";d.firstChild.textContent=n.replace("د. ","").charAt(0);d.children[1].children[0].textContent=n;d.children[1].children[1].textContent=part;lib.appendChild(d)}
 var any=false;
 ["usul","tax"].forEach(function(id){var s=byId[id];if(!s)return;if(libF==="aud"&&!s.audio)return;any=true;lrow(lib,s.name,(TEACH[id]||[""])[0],(TEACH[id]||["","#3a5ea3"])[1],open(s))});
 if(libF!=="aud"){any=true;sech("القانون التجاري");prof("د. حسين عثمان","الإفلاس ثم الأوراق التجارية","#3a5ea3");lrow(lib,"الإفلاس وإعادة الهيكلة والصلح الواقي","الكتاب متاح في التطبيق","#9a948c",open(byId.bankruptcy));lrow(lib,"الأوراق التجارية","الكتاب المرفوع · مكتوب عليه: د. حسين فتحي","#3a5ea3",open(byId.commercial));prof("د. طارق هنداوي","العمليات المصرفية","#8a5aa3");lrow(lib,"العمليات المصرفية","الأسابيع ١ – ٥","#8a5aa3",open(byId.banking))}
 ["conflict","enforcement"].forEach(function(id){var s=byId[id];if(!s)return;if(libF==="aud"&&!s.audio)return;any=true;lrow(lib,s.name,(TEACH[id]||[""])[0],(TEACH[id]||["","#3a5ea3"])[1],open(s))});
 if(libF==="aud"){var n=document.createElement("p");n.className="note";n.textContent="التسجيلات متاحة حاليًا لأصول الفقه فقط (المحاضرتان الأولى والثانية). التجاري ما فيهوش تسجيلات لسه.";lib.appendChild(n)}
}
function sync(){var rd=!$("reader").hidden;document.body.className=rd?"rd":"";bnav.hidden=rd;var t=!lib.hidden?"lib":!lecs.hidden?"lec":!$("reports").hidden?"rep":"home";[].forEach.call(bnav.children,function(b){b.className=b.dataset.t===t?"on":""});if(!$("home").hidden)renderHero();updMini()}
[].forEach.call(bnav.children,function(b){b.onclick=function(){var t=b.dataset.t;if(t==="home"){fromLib=false;goHome()}else if(t==="lib"){openLib()}else if(t==="lec"){openLecs()}else{lecs.hidden=true;lib.hidden=true;cs.hidden=true;openReports()}}});
var mo=new MutationObserver(sync);["home","reports","reader","lib","lecs"].forEach(function(i){mo.observe($(i),{attributes:true,attributeFilter:["hidden"]})});sync();
(window.PENDING||[]).forEach(function(s){mk("card off",s.name,s.msg,"#9a948c")});
var rcur=0;
function openReports(){if(window.__lh)window.__lh();$("title").dataset.sub="";cur=null;$("home").hidden=true;$("reports").hidden=false;$("back").hidden=false;$("title").textContent="تقارير المحاضرات";document.documentElement.style.setProperty("--hh",$("top").offsetHeight+"px");
 var w=$("wk");if(!w.firstChild){for(var n=1;n<=10;n++)(function(n){var b=document.createElement("button");b.textContent="الأسبوع "+n;b.dataset.n=n;b.onclick=function(){showWeek(n)};w.appendChild(b)})(n)}
 showWeek(parseInt(load("rw")||"1",10)||1)}
function showWeek(n){rcur=n;save("rw",n);[].forEach.call($("wk").children,function(b){b.className=(+b.dataset.n===n)?"on":""});var im=$("rimg");$("rerr").hidden=true;im.hidden=false;im.onerror=function(){im.hidden=true;$("rerr").hidden=false};im.alt="تقرير الأسبوع "+n;im.src="reports/report-week"+n+"-v6.jpg";window.scrollTo(0,0)}
$("back").onclick=function(){if(!cs.hidden){cs.hidden=true;$("home").hidden=false;$("back").hidden=true;$("title").textContent="مذاكرة";return}if(!lecs.hidden&&$("reader").hidden){goHome();return}if(!lib.hidden&&$("reader").hidden){goHome();return}var f=fromC,fl=fromLib;lib.hidden=true;closeSub();if(f)openC();else if(fl)openLib()};
function closeSub(){$("title").dataset.sub="أهلاً، محمد";initLecBtn(null);saveT();try{a.pause()}catch(e){}$("aplay").textContent="▶";cur=null;doc=null;$("reader").hidden=true;$("reports").hidden=true;$("home").hidden=false;$("back").hidden=true;$("title").textContent="مذاكرة";lecs.hidden=true;lib.hidden=true;sync()}
function openSub(s){$("title").dataset.sub="";cur=s;save("last",s.id);initLecBtn(s);$("home").hidden=true;$("reader").hidden=false;$("back").hidden=false;document.documentElement.style.setProperty("--hh",$("top").offsetHeight+"px");$("title").textContent=s.name;
 $("pnote").textContent=(s.lecturer?"المحاضرون: "+s.lecturer+". ":"")+"الرقم هنا هو ترتيب الصفحة في ملف PDF، مش رقم الصفحة المطبوع."+(s.note?" "+s.note:"")+(s.tnote?" "+s.tnote:"");$("audiobox").hidden=!s.audio;if(s.audio&&pc===s&&a.src){resumeUI(s)}else{ver=0;if(s.audio)initAudio(s);else if(pc)stopAudio()}
 $("load").hidden=false;$("load").textContent="جاري التحميل…";clearPages();
 pdfjsLib.getDocument({url:s.pdf,disableRange:true,disableStream:true,disableFontFace:true}).promise.then(function(d){doc=d;$("tot").textContent=d.numPages;
  return d.getPage(1).then(function(p1){var v=p1.getViewport({scale:1});ratio=v.height/v.width/cropF();$("load").hidden=true;buildPages(d.numPages);
   var p=parseInt(load("p."+s.id)||"1",10);go(p,true)})}).catch(function(e){$("load").hidden=false;$("load").textContent="تعذّر فتح الكتاب: "+(e&&e.message||e)})}
var ratio=1.41,holders=[],io=null,rendering={},curObs=null;
function pageW(){return Math.max(200,($("stage").clientWidth-4)*scale)}
function clearPages(){if(io)io.disconnect();$("pages").innerHTML="";holders=[];rendering={}}
function buildPages(n){var box=$("pages"),w=pageW();
 io=new IntersectionObserver(function(es){es.forEach(function(e){var h=e.target,k=+h.dataset.n;if(e.isIntersecting)renderPage(k);else releasePage(k)})},{rootMargin:"1200px 0px"});
 for(var k=1;k<=n;k++){var h=document.createElement("div");h.className="pg";h.dataset.n=k;h.style.height=(w*ratio)+"px";h.style.width=w+"px";holders[k]=h;box.appendChild(h);io.observe(h)}
 if(curObs)window.removeEventListener("scroll",curObs);curObs=onScroll;window.addEventListener("scroll",curObs,{passive:true})}
function renderPage(k){var h=holders[k];if(!h||h.dataset.r==="1"||rendering[k])return;rendering[k]=true;
 doc.getPage(k).then(function(pg){var w=pageW(),v0=pg.getViewport({scale:1}),dpr=Math.min(window.devicePixelRatio||1,2);var f_=cropF(k),c_=cropC(k);var v=pg.getViewport({scale:(w/(v0.width*f_))*dpr});
  var cv=document.createElement("canvas");cv.width=v.width;cv.height=v.height;cv.style.width=(w/f_)+"px";cv.style.position="relative";cv.style.maxWidth="none";cv.style.left=(w*c_/f_)+"px";cv.style.height=(v.height/dpr)+"px";
  return pg.render({canvasContext:cv.getContext("2d"),viewport:v}).promise.then(function(){if(!holders[k]||holders[k]!==h||!rendering[k])return;h.style.height=(v.height/dpr)+"px";h.innerHTML="";h.appendChild(cv);addEx(h,k);h.dataset.r="1"})}).catch(function(e){}).then(function(){delete rendering[k]})}
function releasePage(k){var h=holders[k];if(!h)return;delete rendering[k];if(h.dataset.r==="1"){var c=h.firstChild;if(c){c.width=0;c.height=0}h.innerHTML="";h.dataset.r="0"}}
var scT=null;function onScroll(){if(scT)return;scT=setTimeout(function(){scT=null;updCur()},120)}
function updCur(){if(!doc||$("reader").hidden)return;var mid=window.innerHeight*0.35,best=1,bd=1e9;
 for(var k=Math.max(1,page-4);k<=Math.min(doc.numPages,page+6);k++){var r=holders[k].getBoundingClientRect();if(r.top<=mid&&r.bottom>=mid){best=k;bd=0;break}var d=Math.min(Math.abs(r.top-mid),Math.abs(r.bottom-mid));if(d<bd){bd=d;best=k}}
 if(bd>0){for(var k2=1;k2<=doc.numPages;k2++){var r2=holders[k2].getBoundingClientRect();if(r2.top<=mid&&r2.bottom>=mid){best=k2;break}}}
 if(best!==page){page=best;$("pg").value=page;save("p."+cur.id,page)}}
function stickyOff(){var h=$("top").offsetHeight,s=$("sticky").offsetHeight;return h+s+6}
function go(n,first){if(!doc)return;n=Math.max(1,Math.min(doc.numPages,n|0||1));page=n;$("pg").value=n;save("p."+cur.id,n);
 var h=holders[n];if(!h)return;var y=h.getBoundingClientRect().top+window.pageYOffset-stickyOff();window.scrollTo(0,Math.max(0,y));renderPage(n)}
$("prev").onclick=function(){go(page-1)};$("next").onclick=function(){go(page+1)};
$("pg").onchange=function(){go(parseInt($("pg").value,10))};

;(function(){var z=document.getElementById("zin");if(!z)return;var b=document.createElement("button");b.id="fsb";b.type="button";b.style.cssText="margin:0 4px;padding:3px 8px;border-radius:14px;border:1px solid #c29b3c;background:#fbf6ea;color:#14213d;font:600 12px sans-serif;white-space:nowrap";var tg=document.getElementById("tog");tg.parentNode.insertBefore(b,tg);
function lab(){b.textContent=FULL?"مكبّر":"ورقة كاملة"}lab();window.__fsvis=function(s){b.hidden=!(s&&CROPS[s.id])};b.hidden=true;
b.onclick=function(){var o=cropF();FULL=!FULL;try{localStorage.setItem("mz.full",FULL?"1":"0")}catch(e){}lab();ratio=ratio*o/cropF();rezoom()}})();
function rezoom(){var n=page,w=pageW();holders.forEach(function(h){if(!h)return;h.style.width=w+"px";h.style.height=(w*ratio)+"px";if(h.dataset.r==="1"){releasePage(+h.dataset.n)}});go(n)}
$("zin").onclick=function(){scale=Math.min(3,scale+.25);rezoom()};$("zout").onclick=function(){scale=Math.max(.5,scale-.25);rezoom()};
// audio: independent from pages. No page following.
var a=$("aud"),raf=null,lastSave=0,pc=null;
function fmt(t){if(!isFinite(t))return "--:--";t=Math.floor(t||0);var h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return(h?h+":"+(m<10?"0":""):"")+m+":"+(s<10?"0":"")+s}
var ver=0,lec=0;function vers(s){if(s.lecs&&s.lecs[lec]&&s.lecs[lec].audios)return s.lecs[lec].audios;return s.audios||[{src:s.audio,key:s.id}]}function dv(s){return(s.lecs&&s.lecs[lec]&&s.lecs[lec].def!=null)?s.lecs[lec].def:(s.def||0)}
function saveT(){if(pc&&pc.audio&&a.src&&isFinite(a.currentTime))save("t."+vers(pc)[ver].key,a.currentTime)}
function buildSel(s){var v=vers(s),box=$("asel");var pd=(s.lecs&&s.lecs[lec]&&s.lecs[lec].pend)||[];box.innerHTML="";box.hidden=v.length+pd.length<2;if(v.length+pd.length<2)return;
 var cb=document.createElement("button");cb.className="dd";cb.setAttribute("aria-haspopup","listbox");cb.innerHTML="<span></span><i>\u25BE</i>";cb.firstChild.textContent=v[ver].label;
 var ul=document.createElement("div");ul.className="ddm";ul.hidden=true;
 v.forEach(function(x,i){var b=document.createElement("button");b.textContent=x.label;b.className=i===ver?"on":"";b.onclick=function(){ul.hidden=true;if(i===ver)return;saveT();ver=i;initAudio(s)};ul.appendChild(b)});pd.forEach(function(x){var b=document.createElement("button");b.textContent=x.label+" (لسه بيتجهز)";b.disabled=true;b.className="pend";ul.appendChild(b)});
 cb.onclick=function(){ul.hidden=!ul.hidden};box.appendChild(cb);box.appendChild(ul)}
function resumeUI(s){buildSel(s);$("smsg").textContent="";var ln=s.lecs&&s.lecs[lec]&&s.lecs[lec].note;$("lnote").textContent=ln||"";$("lnote").hidden=!ln;$("aplay").textContent=a.paused?"▶":"❚❚";upd();if(!a.paused){cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}}
var lastS=null;function initAudio(s){if(lastS!==s){lastS=s;lec=0;ver=dv(s)}if(!cur||cur!==s||!s.audios)ver=ver<vers(s).length?ver:0;stopAudio(true);pc=s;save("lastl",JSON.stringify({id:s.id,lec:lec,ver:ver}));buildSel(s);$("smsg").textContent="";var ln=s.lecs&&s.lecs[lec]&&s.lecs[lec].note;$("lnote").textContent=ln||"";$("lnote").hidden=!ln;a.src=vers(s)[ver].src;var t=parseFloat(load("t."+vers(s)[ver].key)||"0");
 a.onloadedmetadata=function(){if(t>0&&(!isFinite(a.duration)||t<a.duration)){a.currentTime=t;$("smsg").textContent="كمّلنا من آخر مكان وقفت عنده: "+fmt(t)}upd()}}
function stopAudio(keep){if(pc&&a.src){try{a.pause()}catch(e){}if(!keep)saveT()}a.removeAttribute("src");$("aseek").value=0;$("aplay").textContent="▶";if(!keep)pc=null;updMini()}
function upd(){updMini();var kd=pc&&vers(pc)[ver]&&vers(pc)[ver].dur;$("atime").textContent=fmt(a.currentTime)+" / "+fmt(isFinite(a.duration)?a.duration:(kd||a.duration));var dd=(isFinite(a.duration)&&a.duration>0)?a.duration:(kd>0?kd:0);$("aseek").value=dd>0?Math.round(Math.min(1,a.currentTime/dd)*1000):0}
function tick(){upd();var n=Date.now();if(n-lastSave>2000){saveT();lastSave=n}if(!a.paused)raf=requestAnimationFrame(tick)}
a.onplay=function(){$("aplay").textContent="❚❚";cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)};
a.onpause=function(){$("aplay").textContent="▶";cancelAnimationFrame(raf);upd();saveT()};
a.ontimeupdate=function(){if(a.paused)upd()};a.onseeked=function(){upd();saveT()};
document.addEventListener("visibilitychange",function(){if(document.hidden&&pc&&pc.audio&&a.src){a.pause();saveT()}});
window.addEventListener("pagehide",function(){if(pc&&pc.audio&&a.src){a.pause();saveT()}});
$("aplay").onclick=function(){if(a.paused){a.play().catch(function(){$("smsg").textContent="تعذّر التشغيل"})}else a.pause()};
$("aback").onclick=function(){a.currentTime=Math.max(0,a.currentTime-10)};$("afwd").onclick=function(){a.currentTime=Math.min(isFinite(a.duration)?a.duration:1e9,a.currentTime+10)};
$("aseek").oninput=function(){if(isFinite(a.duration)&&a.duration>0)a.currentTime=$("aseek").value/1000*a.duration};
})();

(function(){var g=function(i){return document.getElementById(i)};var t=g("tog"),b=g("tools"),n=g("pnote");n.hidden=true;b.hidden=true;t.onclick=function(e){e.stopPropagation();var m=window.__lecMenu();m.hidden=!m.hidden};new MutationObserver(function(){if(g("reader").hidden)t.hidden=true;b.hidden=true;n.hidden=true}).observe(g("reader"),{attributes:true,attributeFilter:["hidden"]})})();

;(function(){var au=document.getElementById("aud"),strip=document.querySelector(".pstrip"),old=document.getElementById("spd");if(!au||!strip)return;if(old)old.remove();var R=[1,1.2,1.4,1.5,1.7,1.9,2],cur=1;try{var v=parseFloat(localStorage.getItem("mz.rate"));if(R.indexOf(v)>=0)cur=v}catch(e){}
var b=document.createElement("button");b.type="button";b.id="spb";strip.appendChild(b);
function apply(){try{au.defaultPlaybackRate=cur;au.playbackRate=cur}catch(e){}b.innerHTML="<img src='logo.png' width=16 height=16 alt=''><span></span>";b.lastChild.textContent=cur+"×";b.setAttribute("aria-label","سرعة التشغيل "+cur+" — اضغط للتغيير")}
b.onclick=function(){cur=R[(R.indexOf(cur)+1)%R.length];try{localStorage.setItem("mz.rate",String(cur))}catch(e){}apply()};
["loadedmetadata","loadstart","play","playing"].forEach(function(ev){au.addEventListener(ev,function(){if(au.playbackRate!==cur)try{au.playbackRate=cur}catch(e){}})});apply()})();
;(function(){var rd=document.getElementById("reader"),tools=document.getElementById("tools"),pgi=document.getElementById("pg"),tot=document.getElementById("tot"),pages=document.getElementById("pages");if(!rd||!pages)return;
var el=document.createElement("div");el.id="pidx";el.hidden=true;el.innerHTML="<i></i><b></b>";document.body.appendChild(el);var th=el.firstChild,bub=el.lastChild,drag=false;
function ar(n){return String(n).replace(/\d/g,function(d){return"٠١٢٣٤٥٦٧٨٩"[d]})}
function topOff(){var t=document.getElementById("top"),s=document.getElementById("sticky");return (t?t.offsetHeight:0)+(s?s.offsetHeight:0)+6}
function vis(){return !rd.hidden&&pages.children.length>1&&(parseInt(tot.textContent,10)||0)>1}
function frac(){var m=document.documentElement.scrollHeight-innerHeight;return m>0?Math.min(1,Math.max(0,window.pageYOffset/m)):0}
function place(f){var t=topOff(),h=innerHeight-t-8,th_h=th.offsetHeight||44;th.style.top=(4+f*(h-th_h))+"px";bub.style.top=(4+f*(h-th_h)+th_h/2)+"px"}
function curPage(){var T=parseInt(tot.textContent,10)||1,f=pages.children[0];if(!f)return 1;var ph=f.offsetHeight+8,top=f.getBoundingClientRect().top+window.pageYOffset,n=Math.floor((window.pageYOffset+topOff()-top)/ph)+1;if(frac()>0.999)n=T;return Math.max(1,Math.min(T,n))}
function label(){bub.textContent="صفحة "+ar(curPage())+" من "+ar(tot.textContent||1)}
function upd(){var v=vis();el.hidden=!v;if(!v)return;el.style.top=topOff()+"px";if(!drag){place(frac());label()}}
window.addEventListener("scroll",upd,{passive:true});window.addEventListener("resize",upd);setInterval(upd,500);
function mv(ev){var t=topOff(),h=innerHeight-t-8,f=Math.min(1,Math.max(0,(ev.clientY-t-4-(th.offsetHeight||44)/2)/(h-(th.offsetHeight||44))));place(f);var m=document.documentElement.scrollHeight-innerHeight;window.scrollTo(0,f*m);label()}
el.addEventListener("pointerdown",function(ev){if(!vis())return;drag=true;el.className="drag";try{el.setPointerCapture(ev.pointerId)}catch(e){}mv(ev);ev.preventDefault()});
el.addEventListener("pointermove",function(ev){if(drag){mv(ev);ev.preventDefault()}});
function end(){if(!drag)return;drag=false;el.className="";upd()}
el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);el.addEventListener("lostpointercapture",end);upd()})();

;(function(){var strip=document.querySelector(".pstrip"),sk=document.getElementById("aseek");if(!strip||!sk)return;var L=document.createElement("button");L.type="button";L.id="slk";strip.appendChild(L);var on=false,O="<svg viewBox='0 0 24 24' width=16 height=16 fill=currentColor><path d='M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5zm-3 5a3 3 0 0 1 6 0v3H9V6z'/></svg>",U="<svg viewBox='0 0 24 24' width=18 height=18 fill=none stroke=currentColor stroke-width=2.2 stroke-linecap=round><rect x=4 y=11 width=16 height=10 rx=2.5 fill=currentColor stroke=none /><path d='M8 11V6.5a4 4 0 0 1 7.6-1.7' /></svg>";function ap(){sk.disabled=on;L.classList.toggle("on",on);L.innerHTML=on?O:U;L.setAttribute("aria-pressed",on?"true":"false");L.setAttribute("aria-label",on?"فك قفل شريط التسجيل":"قفل شريط التسجيل")}L.onclick=function(){on=!on;ap()};ap()})();

;(function(){var box=document.getElementById("audiobox"),sel=document.getElementById("asel");if(!box||!sel)return;var d=document.createElement("div");d.id="avar";box.appendChild(d);
var T1="في المحاضرة الأولى تسجيلان: «التسجيل الأصلي» و«شرح بالعامية المصرية». اختار اللي تحبه من القائمة فوق.";
var T2="المتاح للمحاضرة دي «التسجيل الأصلي» بس. «شرح بالعامية المصرية» متاح حاليًا للمحاضرة الأولى بس.";
var T3="للوحدة الأولى (ص٥–٢٦) فيه مسودتا شرح: «الشرح التفصيلي» و«الشرح المختصر بالعامية». وللوحدة التانية (ص٢٧–٥٤) فيه مسودتا شرح: «الشرح التفصيلي» و«الشرح المختصر بالعامية». والتسجيلات السابقة ٩ مقاطع من الكتاب المطبوع (ص٥–٢٦ وص٢٧–٣٩ وص٤٠–٥٤ وص٦٩–٩١ وص١١٣–١٤١ وص١٤٢–١٤٨ وص١٥٠–١٥٦ وص١٧٩–١٨٤ وص١٨٥–١٩٨)، مش محاضرات أسبوعية. اختار من القائمة فوق.";var T5="للأوراق التجارية فيه مسودات شرح لص٥–٢٨ ولص٣١–٧٩ ولص٨٩–١٣٠ ولص١٣٦–١٧٤: «الشرح التفصيلي» (أجزاء) و«الشرح المختصر بالعامية». تسجيلات مولَّدة بالذكاء الاصطناعي ومحدش سمعها، ونطق المصطلحات الفرنسية واللاتينية ماتراجعش بالسماع. ص٢٩–٣٠ وص٨٠–٨٨ وص١٣١–١٣٥ وبعد ص١٧٤ لسه من غير تسجيل.";var T4="المتاح هنا مسودات شرح تفصيلي لنص الكتاب: الأولى (ص٧–٤٠) والتانية (ص٤٠–٦٢) والتالتة (ص٦٣–١٠١) والقرض المصرفي والاعتماد البسيط (ص١٠١–١١٣) والاعتماد المستندي (ص١١٣–١٣٢). تسجيلات مولَّدة بالذكاء الاصطناعي ومحدش سمعها لسه. الشرح المختصر بالعامية متاح للمحاضرة الأولى والتانية، ولسه بيتجهز لباقي المحاضرات.";function u(){var ti=document.getElementById("title").textContent;var t=ti==="التشريع الضريبي"?T3:(ti==="العمليات المصرفية"?T4:(ti==="الأوراق التجارية"?T5:(sel.hidden?T2:T1)));if(d.textContent!==t)d.textContent=t}
setInterval(u,500);u()})();

;(function(){var h=document.getElementById("home");if(!h||document.getElementById("hnote"))return;var n=document.createElement("div");n.id="hnote";n.textContent="التسجيلات الصوتية: افتح أصول الفقه واختار المحاضرة. فيه «التسجيل الأصلي»، وفي المحاضرة الأولى كمان «شرح بالعامية المصرية» تختاره من القائمة فوق المشغّل. الشرح بالعامية متاح حاليًا للمحاضرة الأولى بس، وباقي المحاضرات المتاحة فيها التسجيل الأصلي فقط. وفي العمليات المصرفية فيه مسودة «الشرح المختصر بالعامية» للمحاضرة الأولى والتانية، ولسه بيتجهز للتالتة لحد الخامسة. في التشريع الضريبي ٩ مقاطع صوتية من الكتاب المطبوع (ص٥–٢٦ وص٢٧–٣٩ وص٤٠–٥٤ وص٦٩–٩١ وص١١٣–١٤١ وص١٤٢–١٤٨ وص١٥٠–١٥٦ وص١٧٩–١٨٤ وص١٨٥–١٩٨)، مش محاضرات أسبوعية، وكمان مسودتا شرح للوحدة الأولى (ص٥–٢٦): «الشرح التفصيلي» و«الشرح المختصر بالعامية»، ومسودتا شرح للوحدة التانية (ص٢٧–٥٤): «الشرح التفصيلي» و«الشرح المختصر بالعامية». وفي الأوراق التجارية مسودات شرح لص٥–٢٨ ولص٣١–٧٩ ولص٨٩–١٣٠ ولص١٣٦–١٧٤: «الشرح التفصيلي» (أجزاء) و«الشرح المختصر بالعامية»، من غير ربط بمحاضرة أو أسبوع.";var sec=h.querySelector(".sec");h.insertBefore(n,sec||null)})();

;(function(){var rd=document.getElementById("reader"),st=document.getElementById("sticky"),ti=document.getElementById("title");if(!rd||!st||document.getElementById("covbox"))return;var c=document.createElement("div");c.id="covbox";c.hidden=true;
var p1=document.createElement("p");p1.id="covline";p1.textContent="تغطية الضريبي جزئية. التسجيل مولَّد بالذكاء الاصطناعي، والنطق ماتراجعش بالسماع.";
var d=document.createElement("details");var sm=document.createElement("summary");sm.textContent="تفاصيل التغطية والتنبيهات";d.appendChild(sm);
["الصفحات اللي مالهاش تسجيل لسه: ١–٤. ص٥٥–١٢٣ كلها جوه موضوعات تقارير الأسابيع ٤–٧ (حسب عناوين الكتاب)، ومنها ص٥٥–٦٨ وص٩٢–١١٢ اللي مالهاش تسجيل لسه. تقسيمها بين الأسابيع مش معروف. ص١٥٩–١٧٨: تقرير الأسبوع التاسع بيقول مش مطلوبة. ص١٥٧–١٥٨: تقرير الأسبوع الثامن بيمتد لحد ص١٥٨ وتقرير الأسبوع التاسع بيبدأ عدم الطلب من ص١٥٧، والتعارض ده لسه مفتوح. وبعد ص١٩٨ الصفحات المطلوبة لسه مش مؤكدة، فمفيش تسجيل ليها دلوقتي، والضريبي مكتملش.","التسجيلات مولَّدة بالذكاء الاصطناعي، والنطق ماتراجعش بالسماع.","ده شرح للكتاب المطبوع، مش استشارة قانونية بالقانون الحالي. تعليقات المؤلف في الكتاب (زي ص١٤٠) منسوبة للمؤلف، مش حكم قانوني."].forEach(function(t){var q=document.createElement("p");q.textContent=t;d.appendChild(q)});
c.appendChild(p1);c.appendChild(d);st.parentNode.insertBefore(c,st.nextSibling);
var pend=false,was=false,ld=document.getElementById("load");function u(){var on=!rd.hidden&&ti.textContent==="التشريع الضريبي";if(c.hidden===on)c.hidden=!on;if(!on)d.open=false;if(on&&!was)pend=true;was=on;if(on&&pend&&ld&&ld.hidden){pend=false;var pg=null;try{pg=localStorage.getItem("mz.p.tax")}catch(e){}setTimeout(function(){if(!pg||pg==="1")window.scrollTo(0,0)},350)}}
setInterval(u,400);u()})();

;(function(){var n=document.getElementById("avar"),box=document.getElementById("audiobox"),tp=document.getElementById("atime");if(!n||!box||!tp)return;
var b=document.createElement("button");b.id="avinfo";b.type="button";b.textContent="ⓘ";b.setAttribute("aria-label","معلومات عن التسجيلات المتاحة");b.setAttribute("aria-expanded","false");b.setAttribute("aria-controls","avar");tp.parentNode.appendChild(b);
n.setAttribute("role","note");
function close(){n.classList.remove("open");b.setAttribute("aria-expanded","false")}
b.onclick=function(){var o=!n.classList.contains("open");n.classList.toggle("open",o);b.setAttribute("aria-expanded",o?"true":"false")};
var t=n.textContent;new MutationObserver(function(){if(n.textContent!==t){t=n.textContent;close()}}).observe(n,{childList:true,characterData:true,subtree:true})})();

;(function(){var b=document.getElementById("avinfo"),a=document.getElementById("asel"),bx=document.getElementById("audiobox");if(!b||!a||!bx)return;
function f(){if(a.hidden||bx.hidden)return;var ar=a.getBoundingClientRect(),br=bx.getBoundingClientRect();if(!ar.width)return;var l=Math.round(ar.left-br.left-b.offsetWidth-6);if(l>=0)b.style.left=l+"px"}
setInterval(f,300);f()})();
