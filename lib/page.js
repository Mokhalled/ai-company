// The two pages: sign-in and the app itself.
import { VOICE_JS, VOICE_CSS } from './voice.js';
import { TEAMS } from './rooms.js';
import { ID, person, avatar, people as allPeople, TOOLS } from './identity.js';
import { ago } from './pulse.js';
import { hhmm } from './avail.js';

const baseCss = `
*{box-sizing:border-box}
body{font-size:16.5px}
#nl-badge-frame{display:none!important}
body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;margin:0;color:#1b1b1b;line-height:1.6}
main{max-width:720px;margin:0 auto;padding:22px 16px 40px}
h1{font-size:1.5rem;margin:0 0 6px}
h2{font-size:1.1rem;margin:0 0 10px}
.lead{background:#fff;border:1px solid #e6e9f0;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.8;color:#374151;margin:0 0 12px}
.examples{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.ex{background:#f1f5f9;border:1px solid #e2e8f0;color:#0f3d3e;border-radius:999px;padding:7px 11px;font:inherit;font-size:12.5px;cursor:pointer}
.steps{display:grid;gap:10px;margin-top:8px}
.step{display:flex;gap:10px;align-items:flex-start;background:#fbfaf7;border:1px solid #ece7dd;border-radius:12px;padding:10px 12px}
.sn{width:24px;height:24px;border-radius:50%;background:#0f3d3e;color:#f5c05a;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;flex:0 0 24px}
.sd{font-size:13px;color:#4b5563;line-height:1.7}
.hero{background:#0f3d3e;color:#fff;border-radius:18px;padding:22px 18px;margin:6px 0 14px}
.hi{font-size:13px;color:#a7d8d0}
.ht{font-size:26px;font-weight:800;margin:2px 0 8px}
.hs{font-size:14.5px;color:#cfe9e4;line-height:1.7;max-width:460px}
.hb{margin-top:14px;background:#f5c05a;color:#0f3d3e;border:0;border-radius:12px;padding:13px 22px;font:inherit;font-weight:800;font-size:15px;min-height:44px}
.sub{color:#555;font-size:.95rem;margin:0 0 18px}
.card{background:#fff;border-radius:12px;padding:16px;margin-bottom:14px;box-shadow:0 1px 3px #0001}
label{display:block;font-weight:600;margin-bottom:8px}
textarea{width:100%;height:100px;font:inherit;padding:12px;border:1px solid #c9ced6;border-radius:10px;resize:vertical;background:#fcfcfd}
textarea:focus{outline:2px solid #2563eb;outline-offset:1px}
button{padding:12px 20px;font:inherit;font-weight:600;border:0;border-radius:10px;background:#2563eb;color:#fff;cursor:pointer}
button:disabled{opacity:.55;cursor:default}
#b{flex:1;font-size:1.05rem}
.st{color:#555;font-size:.9rem;margin-top:10px;min-height:1.2em}
.res{white-space:pre-wrap;font:inherit;background:#f2f8f2;border:1px solid #cfe6cf;border-radius:10px;padding:14px}
.res.bad{background:#fdf2f2;border-color:#f0c9c9;color:#8a1c1c}
details{margin-top:14px;border-top:1px solid #eee;padding-top:10px}
summary{cursor:pointer;color:#2563eb;font-size:.92rem}
.ev{padding:5px 9px;border-right:3px solid #ccc;margin:4px 0;white-space:pre-wrap;font-size:13px;color:#444;background:#fafafa;border-radius:4px}
.meeting{border-color:#69c}.split{border-color:#c96}.work{border-color:#6a6}.review{border-color:#a6a}.final{border-color:#333}
footer{margin-top:22px;font-size:.88rem;color:#666}
footer a{color:#2563eb;text-decoration:none}
.people{display:grid;gap:10px;margin-top:4px}
@media(min-width:560px){.people{grid-template-columns:1fr 1fr 1fr}}
.person{display:block;text-decoration:none;color:inherit;border:1px solid #e6e9f0;border-radius:12px;padding:12px}
.person .av{width:36px;height:36px;border-radius:50%;background:#eaf1ff;color:#2f6fed;display:flex;align-items:center;justify-content:center;font-weight:700;margin-bottom:8px}
.person .nm{font-weight:700;font-size:.98rem}
.person .tm{color:#5c6577;font-size:.85rem}
.person .now{color:#2f6fed;font-size:.85rem;margin-top:6px;min-height:1.2em}
.person .last{color:#5c6577;font-size:.82rem;margin-top:2px}
.roster{display:grid;gap:8px;margin-top:6px}
.rrow{display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit;border:1px solid #e6e9f0;border-radius:12px;padding:9px 10px}
.rav{width:34px;height:34px;border-radius:50%;background:#eef2ff;display:flex;align-items:center;justify-content:center;font-size:18px;flex:0 0 34px}
.rn{flex:1 1 auto;min-width:0}
.rn b{font-size:.95rem}.rid{color:#94a3b8;font-size:.75rem;font-family:ui-monospace,Menlo,monospace}
.rr{color:#5c6577;font-size:.82rem}
.bdg{background:#1d4ed8;color:#fff;font-size:10.5px;font-weight:700;border-radius:999px;padding:2px 8px;vertical-align:middle}
.rt{color:#334155;font-size:.78rem;text-align:left;max-width:46%;line-height:1.5}
.who2{display:flex;gap:10px;align-items:center}
.who2 .av{width:40px;height:40px;border-radius:50%;background:#eef2ff;display:flex;align-items:center;justify-content:center;font-size:22px}
.who2 .nm{font-weight:700;font-size:1rem}
.who2 .tm{color:#5c6577;font-size:.86rem}
.jobs{display:grid;gap:8px}
.jobrow{display:block;text-decoration:none;color:inherit;border:1px solid #e6e9f0;border-radius:10px;padding:10px}
.jobrow .jt{font-weight:600;font-size:.92rem}
.jobrow .jm{color:#5c6577;font-size:.82rem}
.jobrow .jb{height:6px;background:#eef1f6;border-radius:999px;overflow:hidden;margin-top:8px}
.jobrow .jb i{display:block;height:100%;background:#2563eb;border-radius:999px}
.muted{color:#5c6577;font-size:.86rem}
.stage{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.stage[hidden]{display:none}
.chip{padding:6px 12px;border-radius:999px;background:#eef1f6;color:#5c6577;font-size:.85rem}
.chip.on{background:#eaf1ff;color:#2f6fed}
.chip.now{background:#2f6fed;color:#fff}
${VOICE_CSS}`;

const NAVCSS = `.nav{display:flex;gap:12px;flex-wrap:wrap;font-size:13px;margin:0 0 10px}.nav a{color:#2563eb;text-decoration:none;white-space:nowrap}`;
const NAV = `<div class="nav"><a href="/">المشاريع</a><a href="/desk">مكتب المدير</a><a href="/meeting">الاجتماع</a><a href="/watch">المشرف</a></div>`;
const shell = (title, body) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>${title}</title>
<style>${baseCss}${NAVCSS}</style></head><body>${NAV}${body}</body></html>`;

export const loginPage = (msg = '') => shell('شركة الذكاء الاصطناعي - دخول', `
<main>
  <h1>شركة الذكاء الاصطناعي</h1>
  <p class="sub">هذه الصفحة خاصة. اكتب كلمة المرور للدخول.</p>
  <div class="card">
    <form method=post action=/api/login>
      <label for=p>كلمة المرور</label>
      <input id=p type=password name=password autofocus required style="width:100%;padding:12px;font:inherit;border:1px solid #c9ced6;border-radius:10px">
      <button style="width:100%;margin-top:12px">دخول</button>
    </form>
    ${msg ? `<p class="st" style="color:#b00">${msg}</p>` : ''}
  </div>
</main>`);

export const appPage = ({ rooms = null, manager = null, memory = null, pulses = [], jobs = [], sup = {} } = {}) => {
  const st = (id) => (rooms && rooms.teams && rooms.teams[id]) || { task: '', done: [] };
  const roster = allPeople().map(p => `<a class="rrow" href="/agent?id=${p.id}">
      <div class="rav">${avatar(p, 34)}</div>
      <div class="rn"><b>${p.name}</b> <span class="rid">#${p.num}</span>${p.badge ? ` <span class="bdg">${p.badge}</span>` : ''}<div class="rr">${p.role}</div>${p.perm ? `<div class="rr" style="color:#64748b">${p.perm}</div>` : ''}</div>
      <div class="rt">${(p.takes || []).slice(0, 3).join(' · ')}</div>
    </a>`).join('');
  const people = TEAMS.map(t => {
    const s = st(t.id);
    const now = s.task ? `يعمل الآن على: ${s.task}` : '';
    const last = (s.done && s.done[0]) ? `آخر شغل: ${s.done[0].title}` : 'جاهز للشغل';
    const p = person(t.id);
    return `<a class="person" href="/agent?id=${t.id}">
      <div class="av">${avatar(p, 36)}</div>
      <div class="nm">${t.name}</div>
      <div class="tm">${t.team} · ID #${p.num}</div>
      <div class="now">${now}</div>
      <div class="last">${last}</div>
    </a>`;
  }).join('');

  return shell('شركة الذكاء الاصطناعي', `
<main>
  <div class="hero">
    <div class="hi">محمد · #01</div>
    <div class="ht">المدير التنفيذي</div>
    <div class="hs">الفريق شغال دلوقتي — إنستنكت بيبني وينفذ، ومحمد وZylaro معاه.</div>
    <button class="hb" id="hstart" type="button">ابدأ مهمة</button>
  </div>
  <p class="lead">دي شركة صغيرة شغالة بالعربي: إنت بتكتب المهمة، الفريق بيعمل اجتماع ويقسّمها على اللي أقوى فيها، وكل واحد بينفذ جزئه، والنتيجة بتظهر في صفحة المهمة.</p>

  <div class="card">
    <h2>إزاي بيشتغل</h2>
    <div class="steps">
      <div class="step"><span class="sn">١</span><div><b>اكتب المهمة</b><div class="sd">مربع واحد في الصفحة دي، أو اتكلم بالميكروفون.</div></div></div>
      <div class="step"><span class="sn">٢</span><div><b>الفريق يستلمها</b><div class="sd">كل واحد بيقول أقوى حاجة عنده في المهمة دي، واللي أقوى فيها بياخدها. لو مش متاح أو خلّص حصته، بتروح لغيره وبنقولك ليه.</div></div></div>
      <div class="step"><span class="sn">٣</span><div><b>تابع النتيجة</b><div class="sd">النتيجة بتظهر في صفحة المهمة، واللينك بيوصلك هنا وفي "شغل شغال دلوقتي".</div></div></div>
    </div>
  </div>

  <div class="card" id="disp">
    <div class="who2"><div class="av">${avatar({name:'مهمة'}, 40)}</div>
      <div><div class="nm">مهمة جديدة · بتبدأ باجتماع</div><div class="tm">الفريق بيتجمع، كل واحد يقول أقوى في إيه، وبعدها الشغل يبدأ</div></div>
    </div>
    <textarea id=dt placeholder="مثال: قارن أسعار ٣ منافسين واكتب ملخص"></textarea>
    <div class="examples">${['قارن أسعار ٣ منافسين واكتب ملخص', 'اكتب إعلان لمتجر كتب واعمل صورة غلاف', 'راجع صفحة المتجر وارفع تقرير بالغلط', 'اعمل فيديو قصير عن الكتاب الجديد'].map(t => `<button type="button" class="ex" data-t="${t}">${t}</button>`).join('')}</div>
    <div class="row"><button id=db>ابدأ اجتماع</button><span id=dst class=st style="align-self:center"></span></div>
  </div>

  <div class="card" id="inst">
    <div class="who2"><div class="av">${avatar(person('instinct'), 40)}</div>
      <div><div class="nm">إنستنكت · ID #00 <span class="bdg" style="background:#0f766e">رئيس اللجنة التنفيذية</span></div><div class="tm">بتاخد الشغل التقيل</div></div>
    </div>
    <div class="muted" style="margin:8px 0 6px">بيرجّع: بحث بمصادره، نصوص، صور، وتقارير. بياخد من ٢٠ لـ٦٠ ثانية في الغالب. مش بيتحسب على الموديلات المجانية.</div>
    <textarea id=it placeholder="مثال: راجع العقد ده واستخرج البنود المهمة، وابعتلي ملف بالملخص"></textarea>
    <div class="row"><button id=ib>ابعت لإنستنكت</button><a href="/agent?id=instinct" style="align-self:center;font-size:.88rem">صفحتها</a></div>
    <div id=ist class=st></div>
  </div>

  <div class="card" id="moh">
    <div class="who2"><div class="av">${avatar(person('mohamed'), 36)}</div>
      <div><div class="nm">محمد (شريك) · ID #12</div><div class="tm">التنفيذ والملفات</div></div>
    </div>
    <div class="muted" style="margin:8px 0 6px">بيرجّع: تنفيذ ميداني ورفع ملفات. مهامه بتوصله عن طريق إنستنكت أو صفحته الخاصة.</div>
    <textarea id=mt placeholder="مثال: راجع العقد ده واستخرج البنود المهمة، وابعتلي ملف بالملخص"></textarea>
    <div class="row"><button id=mb>ابعت لمحمد</button><a href="/agent?id=mohamed" style="align-self:center;font-size:.88rem">صفحتها</a></div>
    <div id=mst class=st></div>
  </div>

  <div class="card">
    <h2>الفريق كله وتوزيع الشغل</h2>
    <div class="roster">${roster}</div>
  </div>

  <div class="card" id="zyl">
    <div class="who2"><div class="av">${avatar(person('zylaro'), 36)}</div>
      <div><div class="nm">Zylaro · ID #13</div><div class="tm">عضو فريق</div></div>
    </div>
    <div class="muted" style="margin:8px 0 6px">بيرجّع: تنفيذ ومراجعة سريعة وملفات. مهامه بتوصله عن طريق إنستنكت أو صفحته الخاصة.</div>
    <textarea id=zt placeholder="مثال: راجع العقد ده واستخرج البنود المهمة، وابعتلي ملف بالملخص"></textarea>
    <div class="row"><button id=zb>ابعت لـ Zylaro</button><a href="/agent?id=zylaro" style="align-self:center;font-size:.88rem">صفحتها</a></div>
    <div id=zst class=st></div>
  </div>

  <div class="card">
    <h2>الفريق دلوقتي</h2>
    <div class="roster">${(pulses || []).map(p => `<div class="rrow"><div class="rav">${avatar(p, 34)}</div>
      <div class="rn"><b>${p.name}</b> <span class="rid">#${p.num}</span>${p.badge ? ` <span class="bdg">${p.badge}</span>` : ''}<div class="rr">${p.text ? p.text : 'مستني شغل'}</div>${p.avail && !p.avail.available ? `<div class="rr" style="color:#b45309">مش متاح لحد ${hhmm(p.avail.until)}${p.avail.note ? ' · ' + p.avail.note : ''}</div>` : '<div class="rr" style="color:#15803d">متاح دلوقتي</div>'}</div>
      <div class="rt">${p.at ? ago(p.at) : ''}</div></div>`).join('')}</div>
  </div>

  <div class="card">
    <h2>الأدوات اللي بنستخدمها وقت الحاجة</h2>
    <div class="roster">${TOOLS.map(t => `<div class="rrow"><div class="rav">${avatar({name:t.name}, 34)}</div><div class="rn"><b>${t.name}</b><div class="rr">${t.note}</div></div></div>`).join('')}</div>
    <div class="muted" style="margin-top:6px">أدوات، مش أعضاء: بنروح لها لما الشغل يحتاجها.</div>
  </div>

  <div class="card">
    <h2>الحدود اليومية</h2>
    <div class="roster">
      <div class="rrow"><div class="rn"><b>فيديو</b><div class="rr">٢ لكل عضو في اليوم · بيتجدد ١٢ بالليل</div></div></div>
      <div class="rrow"><div class="rn"><b>صور</b><div class="rr">٦ لكل عضو في اليوم</div></div></div>
      <div class="rrow"><div class="rn"><b>بحث</b><div class="rr">٤٠ لكل عضو في اليوم</div></div></div>
      <div class="rrow"><div class="rn"><b>موديل</b><div class="rr">٢٠٠ نداء لكل عضو في اليوم</div></div></div>
    </div>
  </div>

  <div class="card">
    <h2>الشغل دلوقتي</h2>
    <div class="roster">${Object.values(sup || {}).map(s => `<div class="rrow"><div class="rav">${avatar(person(s.id), 34)}</div>
      <div class="rn"><b>${s.name}</b><div class="rr">${s.active || s.stalled ? `<span style="color:#15803d">شغال</span>` : `<span style="color:#2563eb">مستني قرار منك</span>`} ${s.waiting ? `<span class="muted">· ${s.waiting} بند مستني</span>` : ''}</div>
      ${(s.items || []).slice(0, 2).map(i => `<div class="rr" style="color:#64748b">${i.task} · ${i.waiting ? 'مستني قرار منك' : 'شغال'}</div>`).join('')}</div></div>`).join('')}</div>
  </div>

  <div class="card">
    <h2>آخر النتائج</h2>
    ${(jobs || []).length ? (jobs || []).slice(0, 5).map(j => `<div class="rrow"><div class="rn"><b>${j.task || 'مهمة'}</b><div class="rr">${j.status === 'done' ? 'خلص' : j.status === 'error' ? 'وقف' : j.status === 'waiting' ? 'مستني' : 'شغال'} · ${j.stage || ''}</div></div><div class="rt"><a href="/job?id=${encodeURIComponent(j.job)}">افتح</a> · <a href="/api/file?job=${encodeURIComponent(j.job)}">نزّل</a></div></div>`).join('') : '<div class="muted">مفيش نتايج لسه. أول مهمة هتظهر هنا.</div>'}
  </div>

  <div class="card">
    <h2>شغل شغال دلوقتي</h2>
    <div id="jobs" class="jobs"><div class="muted">مفيش شغل شغال دلوقتي.</div></div>
  </div>

  <div class="card">
    <label for=t>ما المهمة التي تريدها؟</label>
    <textarea id=t placeholder="مثال: خطة تسويق مختصرة لمتجر ملابس صغير في الإسكندرية"></textarea>
    <div class="row">
      <button id=mic class="mic" type="button" hidden>🎤 اتكلم</button>
      <button id=b>ابدأ المهمة</button>
    </div>
    <div id=stage class=stage hidden>
      <span class=chip data-i=0>الاجتماع</span>
      <span class=chip data-i=1>تقسيم الشغل</span>
      <span class=chip data-i=2>التنفيذ</span>
      <span class=chip data-i=3>المراجعة</span>
      <span class=chip data-i=4>النتيجة</span>
    </div>
    <div id=st class=st></div>
  </div>

  <div class="card" id=out hidden>
    <div class="row" style="margin:0 0 10px">
      <h2>النتيجة</h2>
      <button id=spk class="spk" type="button" hidden>🔊 اسمع النتيجة</button>
    </div>
    <div id=res class=res></div>
    <div id=vnote class=st></div>
    <details><summary>كيف عمل الفريق على المهمة</summary><div id=log></div></details>
  </div>

  <footer>
    <a href="/meeting">الاجتماع المفتوح</a> · <a href="/rooms">غرف الفريق والاجتماع</a> · <a href="/rooms?view=private">غرفتي الخاصة</a> · <a href="/rooms?view=manager">غرفة المدير</a> · <a href="/report">التقرير اليومي</a>
  </footer>
</main>
<script>${VOICE_JS}</script>
<script>
const $ = i => document.getElementById(i);
const cls = {meeting:'meeting',split:'split',work:'work',review:'review',final:'final'};
const show = (text, bad) => {
  $('out').hidden = false;
  $('res').textContent = text;
  $('res').className = bad ? 'res bad' : 'res';
  setSpk();
};
const setSpk = () => {
  const has = VI.hasArabic();
  $('spk').hidden = !has || $('out').hidden;
  $('vnote').textContent = (!has && !$('out').hidden) ? 'لا يوجد صوت عربي مثبت على هذا الجهاز. النتيجة مكتوبة كما هي.' : '';
};
VI.onVoices(setSpk);
setSpk();
$('spk').onclick = () => VI.speak($('res').textContent, s => { $('vnote').textContent = s; });

const mic = $('mic');
if (VI.canListen) mic.hidden = false;
mic.onclick = () => VI.listen(mic, t => {
  const box = $('t');
  box.value = (box.value.trim() ? box.value.trim() + ' ' : '') + t;
  $('st').textContent = '';
}, s => { $('st').textContent = s; });

// مؤشر المرحلة: بيتحدث من /api/progress كل ثانية ونصف أثناء الشغل
const IDX = {meeting:0, split:1, 'work:research':1, 'work:writing':2, 'work:review':3, review:3, final:4, done:4};
const chips = Array.from(document.querySelectorAll('#stage .chip'));
const setStage = (stage) => {
  $('stage').hidden = false;
  const i = IDX[stage];
  chips.forEach(c => {
    const n = Number(c.dataset.i);
    c.className = 'chip' + (i == null ? '' : n < i ? ' on' : n === i ? (stage === 'done' ? ' on' : ' now') : '');
  });
};
let poller = null;
const startPoll = () => {
  stopPoll();
  setStage('meeting');
  poller = setInterval(async () => {
    try {
      const r = await fetch('/api/progress', { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (j && j.stage) setStage(j.stage);
    } catch (e) {}
  }, 1500);
};
const stopPoll = () => { if (poller) clearInterval(poller); poller = null; };

$('b').onclick = async () => {
  const task = $('t').value.trim();
  if (!task) { $('st').textContent = 'اكتب المهمة أولًا أو اتكلم بالميكروفون.'; $('t').focus(); return; }
  $('b').disabled = true; $('st').textContent = 'الفريق يعمل الآن… قد يأخذ من ٢٠ إلى ٦٠ ثانية.';
  $('log').innerHTML = ''; $('res').textContent = ''; $('out').hidden = true;
  startPoll();
  const render = (j) => {
    (j.events || []).forEach(e => {
      const d = document.createElement('div');
      d.className = 'ev ' + (cls[e.stage] || '');
      d.textContent = (e.who ? e.who + ': ' : '') + e.msg;
      $('log').appendChild(d);
    });
    setStage('done');
    show(j.result || 'لم يرجع الفريق نتيجة.');
    $('st').textContent = 'تم. النتيجة في الأسفل.';
    $('out').scrollIntoView({ behavior:'smooth', block:'start' });
  };
  try {
    const r = await fetch('/api/run', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ task }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { stopPoll(); show(j.error || ('فشل الطلب (HTTP ' + r.status + ')'), true); $('st').textContent = ''; return; }
    const job = j.jobId;
    if (!job) { stopPoll(); show('لم تبدأ المهمة. جرّب مرة أخرى.', true); $('st').textContent = ''; return; }
    const started = Date.now();
    await new Promise((resolve) => {
      const tick = async () => {
        if (Date.now() - started > 240000) { stopPoll(); show('المهمة خدت وقت طويل. جرّب مرة أخرى.', true); $('st').textContent = ''; return resolve(); }
        try {
          const pr = await fetch('/api/progress?job=' + encodeURIComponent(job), { cache:'no-store' });
          const pj = await pr.json().catch(() => ({}));
          if (pj && pj.stage) setStage(pj.stage);
          if (pj && pj.status === 'done') { stopPoll(); render(pj); return resolve(); }
          if (pj && pj.status === 'error') { stopPoll(); show(pj.error || 'فشلت المهمة.', true); $('st').textContent = ''; return resolve(); }
        } catch (e) {}
        setTimeout(tick, 1500);
      };
      setTimeout(tick, 1200);
    });
  } catch (err) {
    stopPoll();
    show('تعذر الاتصال. جرّب مرة أخرى. (' + err.message + ')', true);
    $('st').textContent = '';
  } finally {
    $('b').disabled = false;
  }
};

// كل المهام اللي شغالة في نفس الوقت، ولكل واحدة صفحتها
const escH = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const STAGE_AR = {instinct:'إنستنكت',meeting:'الاجتماع',split:'تقسيم الشغل',work:'التنفيذ',review:'المراجعة',image:'صورة',final:'لمّ النتيجة',done:'خلص'};
const PCT = (s) => { const i = ['meeting','split','work:research','work:writing','work:review','review','image','final','done'].indexOf(s); return Math.round(((Math.max(0, i) + 1) / 9) * 100); };
const jobsBox = $('jobs');
const jobsTick = async () => {
  try {
    const r = await fetch('/api/jobs', { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    const list = (j && j.jobs) || [];
    if (!list.length) { jobsBox.innerHTML = '<div class="muted">مفيش شغل شغال دلوقتي.</div>'; return; }
    jobsBox.innerHTML = list.map(x => '<a class="jobrow" href="/job?id=' + encodeURIComponent(x.job) + '">' +
      '<div class="jt">' + escH(x.task || 'مهمة') + '</div>' +
      '<div class="jm">' + (STAGE_AR[x.stage] || escH(x.stage) || 'شغال') + ' · ' + (x.status === 'done' ? 'خلص' : x.status === 'error' ? 'وقف' : x.status === 'waiting' ? 'مستني إنستنكت' : 'شغال') + '</div>' +
      '<div class="jb"><i style="width:' + (x.status === 'done' ? 100 : PCT(x.stage)) + '%"></i></div></a>').join('');
  } catch (e) {}
};
jobsTick();
setInterval(jobsTick, 3000);

const hb = document.getElementById('hstart');
if (hb) hb.onclick = () => { const t = document.getElementById('dt') || document.getElementById('t'); if (t) { t.scrollIntoView({ behavior:'smooth', block:'center' }); t.focus(); } };

document.querySelectorAll('.ex').forEach(b => { b.onclick = () => { const t = document.getElementById('dt'); t.value = b.dataset.t; t.focus(); }; });
const db = document.getElementById('db');
if (db) db.onclick = async () => {
  const box = document.getElementById('dt');
  const out = document.getElementById('dst');
  const task = box.value.trim();
  if (!task) { out.textContent = 'اكتب المهمة الأول.'; box.focus(); return; }
  db.disabled = true; out.textContent = 'بوزّع…';
  try {
    const r = await fetch('/api/dispatch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { out.textContent = j.error || 'مش قادر أوزّع المهمة.'; return; }
    out.innerHTML = 'راحت لـ <b>' + escH(j.name) + '</b> (' + escH(j.role) + ') لأن ' + escH(j.why) +
      ' · <a href="' + escH(j.url) + '">تابعها</a>';
    box.value = '';
  } catch (e) { out.textContent = 'مشكلة في الاتصال. جرّب تاني.'; }
  finally { db.disabled = false; }
};

const sendTo = async (btn, box, status, member) => {
  const t = box.value.trim();
  if (!t) { status.textContent = 'اكتب المهمة الأول.'; box.focus(); return; }
  btn.disabled = true; status.textContent = 'بتبعت…';
  try {
    const r = await fetch('/api/instinct', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task: t, member }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { status.textContent = j.error || 'مش قادر أسجل المهمة.'; }
    else { status.innerHTML = 'وصلت. تابعها من <a href="/job?id=' + encodeURIComponent(j.job) + '">صفحة المهمة</a>.'; box.value = ''; jobsTick(); }
  } catch (e) { status.textContent = 'مشكلة في الاتصال.'; }
  btn.disabled = false;
};
$('ib').onclick = () => sendTo($('ib'), $('it'), $('ist'), 'instinct');
$('mb').onclick = () => sendTo($('mb'), $('mt'), $('mst'), 'mohamed');
$('zb').onclick = () => sendTo($('zb'), $('zt'), $('zst'), 'zylaro');
</script>`);
};

// صفحة المشرف: حالة كل عضو + سجل اللي المشرف عمله
export const watchPage = ({ state = {}, log = [] } = {}) => {
  const rows = Object.values(state || {});
  return shell('المشرف', `
<main>
  <div class="hero" style="padding:18px"><div class="hi">كل دقيقة</div><div class="ht" style="font-size:22px">المشرف</div><div class="hs">بيبص على الشغل كل دقيقة. مفيش عضو بيقف: اللي بيوقف بياخد بند تاني في نفس اللحظة، والبند نفسه بيتسجل بسببه وبيتحول للي يقدر يشيله.</div></div>
  <div class="card"><h2>حالة الفريق</h2>
    <div class="roster">${rows.map(s => `<div class="rrow"><div class="rav">${avatar(person(s.id), 34)}</div>
      <div class="rn"><b>${s.name}</b><div class="rr">${s.active || s.stalled ? `<span style="color:#15803d">شغال</span>` : `<span style="color:#2563eb">مستني قرار منك</span>`} ${s.waiting ? `<span class="muted">· ${s.waiting} بند مستني</span>` : ''}</div>
      ${(s.items || []).slice(0, 3).map(i => `<div class="rr" style="color:#64748b">${i.task} · ${i.waiting ? 'مستني قرار منك' : 'شغال'} · ${Math.round(i.age / 60000)} دقيقة</div>`).join('')}</div></div>`).join('')}</div>
  </div>
  <div class="card"><h2>سجل المشرف</h2>
    ${(log || []).length ? log.slice(0, 20).map(e => `<div class="step"><span class="sn">${e.action === 'handoff' ? '↔' : e.action === 'quiet' ? '✓' : '!'}</span><div><div class="sd">${e.line || ''}</div>${e.next ? `<div class="sd" style="color:#0f766e">الخطوة: ${e.next}</div>` : ''}<div class="sd" style="color:#94a3b8;font-size:11.5px">${new Date(e.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}${e.job ? ' · ' + e.job : ''}</div></div></div>`).join('') : '<div class="muted">لسه مفيش سجل.</div>'}
  </div>
</main>`);
};

export const projectsPage = ({ projects = [] } = {}) => shell('المشاريع', `
<main>
  <div class="hero" style="padding:16px"><div class="hi">كل مشروع بصفحته</div><div class="ht" style="font-size:22px">المشاريع</div><div class="hs">كل مشروع شغال، حالته وآخر حركة فيه. افتح أي واحد تشوف الشغل وصل فين.</div></div>
  <div class="card">${(projects || []).slice().sort((a, b) => Number(b.upd || b.at || 0) - Number(a.upd || a.at || 0)).map(p => {
    const last = Number(p.upd || p.at || 0);
    const when = last ? new Date(last).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' }) : '';
    const st = p.status === 'done' ? 'خلص' : 'شغال';
    return `<a class="rrow" href="/p?id=${encodeURIComponent(p.id)}"><div class="rn"><b>${p.name}</b><div class="rr">${st} · آخر حركة ${when} · ${(p.msgs || []).length} رسالة${p.plan ? ' · فيه خطة خارجية' : ''}</div></div><div class="rt">افتح</div></a>`;
  }).join('') || '<div class="muted">مفيش مشاريع لسه.</div>'}</div>
</main>`);

// مكتب المدير: شاشة واحدة — المشاريع، كل عضو بيعمل إيه دلوقتي، واللي خلص بدليله
export const deskPage = ({ live = {}, projects = [], arts = [] } = {}) => {
  const ids = ['instinct', 'mohamed', 'zylaro'];
  const names = { instinct: ['إنستنكت', '00', 'رئيس اللجنة التنفيذية'], mohamed: ['محمد (شريك)', '12', 'التنفيذ والملفات'], zylaro: ['Zylaro', '13', 'التنفيذ والمراجعة السريعة'] };
  const artsBy = {};
  for (const a of arts) { (artsBy[a.projectId] = artsBy[a.projectId] || []).push(a); }
  return shell('مكتب المدير', `
<main>
  <div class="hero" style="padding:16px"><div class="hi">شاشة واحدة</div><div class="ht" style="font-size:22px">مكتب المدير</div><div class="hs">المشاريع، كل عضو بيعمل إيه دلوقتي، واللي خلص بدليله.</div></div>

  <div class="card"><h2>الفريق دلوقتي</h2>
  ${ids.map(id => { const s2 = live[id] || {}; const items = (s2.items || []).filter(i => i.status !== 'done'); const cur = items[0]; const nm = names[id]; return `<div class="rrow" style="display:block"><div class="rn"><b>${nm[0]} · #${nm[1]}</b><div class="rr">${cur ? `شغال: ${cur.task} <span class="muted">· ${Math.round(Number(cur.age || 0) / 60000)} دقيقة</span>` : 'مستني قرار منك'}</div></div></div>`; }).join('')}
  </div>

  <div class="card"><h2>المشاريع</h2>
  ${(projects || []).slice().sort((a, b) => Number(b.upd || b.at || 0) - Number(a.upd || a.at || 0)).map(p => {
    const done = artsBy[p.id] || [];
    const when = Number(p.upd || p.at || 0) ? new Date(Number(p.upd || p.at)).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' }) : '';
    return `<div style="border-top:1px solid #f1f5f9;padding:10px 0">
      <a href="/p?id=${encodeURIComponent(p.id)}" style="font-weight:700;color:#0f3d3e">${p.name}</a>
      <div class="muted">${p.status === 'done' ? 'خلص' : 'شغال'} · آخر حركة ${when} · ${(p.msgs || []).length} رسالة</div>
      ${done.length ? `<div class="muted" style="margin-top:4px">دليل الشغل:</div>` + done.map(a => `<div class="rr">• ${a.by}: ${a.title} — <a href="/api/piece?id=${encodeURIComponent(a.id)}">الملف</a></div>`).join('') : `<div class="muted" style="margin-top:4px">لسه مفيش ملفات مسلّمة.</div>`}
    </div>`;
  }).join('') || '<div class="muted">مفيش مشاريع لسه.</div>'}
  </div>
</main>`);
};

// الرئيسية: المشاريع هي السطح الأساسي — مهمة جديدة فوق، وتحتها كل مشروع بدليله
export const projectsHome = ({ projects = [], arts = [] } = {}) => {
  const artsBy = {};
  for (const a of arts) { (artsBy[a.projectId] = artsBy[a.projectId] || []).push(a); }
  const rows = (projects || []).slice().sort((a, b) => Number(b.upd || b.at || 0) - Number(a.upd || a.at || 0));
  return shell('المشاريع', `
<main>
  <div class="hero" style="padding:16px"><div class="hi">كل الشغل هنا</div><div class="ht" style="font-size:22px">المشاريع</div><div class="hs">اكتب المهمة، والفريق يفتح اجتماع ويقسّمها، وكل واحد يسلّم جزئه بملفه. افتح أي مشروع تشوف النقاش والشغل.</div></div>

  <div class="card">
    <form id="nf" style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="nt" placeholder="اكتب المهمة… مثال: خطة تسويق لمتجر ملابس أطفال" style="flex:1;min-width:200px;padding:12px;border:1px solid #d7dbe3;border-radius:12px;font:inherit">
      <button type="submit" style="background:#0f3d3e;color:#fff;border:0;border-radius:12px;padding:12px 18px;font-weight:800;font-family:inherit">ابدأ</button>
    </form>
    <div class="muted" id="nh" style="margin-top:6px">المهمة بتفتح مشروع جديد، والأعضاء بيفتحوا اجتماع قبل أي تنفيذ.</div>
  </div>

  <div class="card">
  ${rows.length ? rows.map(p => {
    const done = artsBy[p.id] || [];
    const when = Number(p.upd || p.at || 0) ? new Date(Number(p.upd || p.at)).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' }) : '';
    return `<a class="rrow" href="/p?id=${encodeURIComponent(p.id)}" style="display:block"><div class="rn"><b>${p.name}</b>
      <div class="rr">${p.status === 'done' ? 'خلص' : 'شغال'} · آخر حركة ${when} · ${(p.msgs || []).length} رسالة</div>
      ${done.length ? `<div class="rr" style="color:#64748b">دليل الشغل: ${done.map(a => `${a.by}: ${a.title}`).join(' · ')}</div>` : `<div class="rr" style="color:#94a3b8">لسه مفيش ملفات مسلّمة.</div>`}
      </div><div class="rt">افتح</div></a>`;
  }).join('') : '<div class="muted">مفيش مشاريع لسه. اكتب مهمة فوق.</div>'}
  </div>
</main>
<script>
document.getElementById('nf').onsubmit = async function(e){
  e.preventDefault();
  const t = document.getElementById('nt').value.trim();
  const h = document.getElementById('nh');
  if (!t) { h.textContent = 'اكتب المهمة الأول.'; return; }
  h.textContent = 'بنفتح المشروع والاجتماع…';
  try {
    const r = await fetch('/api/dispatch', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ task: t }) });
    const j = await r.json();
    if (j.project) location.href = j.project; else if (j.url) location.href = j.url; else h.textContent = j.error || 'مش قادر أبدأ دلوقتي.';
  } catch(err) { h.textContent = 'مشكلة في الاتصال.'; }
};
</script>`);
};
