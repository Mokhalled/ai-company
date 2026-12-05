// The two pages: sign-in and the app itself.
import { VOICE_JS, VOICE_CSS } from './voice.js';
import { TEAMS } from './rooms.js';
import { ID, person, avatar } from './identity.js';

const baseCss = `
*{box-sizing:border-box}
#nl-badge-frame{display:none!important}
body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;margin:0;color:#1b1b1b;line-height:1.6}
main{max-width:720px;margin:0 auto;padding:22px 16px 40px}
h1{font-size:1.5rem;margin:0 0 6px}
h2{font-size:1.1rem;margin:0 0 10px}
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

const shell = (title, body) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>${title}</title>
<style>${baseCss}</style></head><body>${body}</body></html>`;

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

export const appPage = ({ rooms = null, manager = null, memory = null } = {}) => {
  const st = (id) => (rooms && rooms.teams && rooms.teams[id]) || { task: '', done: [] };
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
  <h1>شركة الذكاء الاصطناعي</h1>
  <p class="sub">زملاء بيشتغلوا معك: سلمى بتدور، ياسر بيكتب، أحمد بتراجع، وإنستنكت بتاخد الشغل التقيل. اكتب المهمة واضغط زر واحد.</p>

  <div class="card" id="inst">
    <div class="who2"><div class="av">🧠</div>
      <div><div class="nm">إنستنكت · ID #00</div><div class="tm">بتاخد الشغل التقيل</div></div>
    </div>
    <div class="muted" style="margin:8px 0 6px">مهمة ليها مش بتتحسب على الموديلات المجانية خالص.</div>
    <textarea id=it placeholder="مثال: راجع العقد ده واستخرج البنود المهمة، وابعتلي ملف بالملخص"></textarea>
    <div class="row"><button id=ib>ابعت لإنستنكت</button><a href="/agent?id=instinct" style="align-self:center;font-size:.88rem">صفحتها</a></div>
    <div id=ist class=st></div>
  </div>

  <div class="card" id="moh">
    <div class="who2"><div class="av">${avatar(person('mohamed'), 36)}</div>
      <div><div class="nm">محمد · ID #12</div><div class="tm">عضو فريق</div></div>
    </div>
    <div class="muted" style="margin:8px 0 6px">مهامه بتوصله عن طريق إنستنكت، مش من الموقع.</div>
    <textarea id=mt placeholder="مثال: راجع العقد ده واستخرج البنود المهمة، وابعتلي ملف بالملخص"></textarea>
    <div class="row"><button id=mb>ابعت لمحمد</button><a href="/agent?id=mohamed" style="align-self:center;font-size:.88rem">صفحتها</a></div>
    <div id=mst class=st></div>
  </div>

  <div class="card">
    <h2>الفريق الآن</h2>
    <div class="people">${people}</div>
  </div>

  <div class="card" id="zyl">
    <div class="who2"><div class="av">${avatar(person('zylaro'), 36)}</div>
      <div><div class="nm">Zylaro · ID #13</div><div class="tm">عضو فريق</div></div>
    </div>
    <div class="muted" style="margin:8px 0 6px">مهامه بتوصله عن طريق إنستنكت، مش من الموقع.</div>
    <textarea id=zt placeholder="مثال: راجع العقد ده واستخرج البنود المهمة، وابعتلي ملف بالملخص"></textarea>
    <div class="row"><button id=zb>ابعت لـ Zylaro</button><a href="/agent?id=zylaro" style="align-self:center;font-size:.88rem">صفحتها</a></div>
    <div id=zst class=st></div>
  </div>

  <div class="card">
    <h2>الفريق الآن</h2>
    <div class="people">${people}</div>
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
      <span class=chip data-i=1>سلمى بتدور</span>
      <span class=chip data-i=2>ياسر بيكتب</span>
      <span class=chip data-i=3>أحمد بتراجع</span>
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
const STAGE_AR = {instinct:'إنستنكت',meeting:'الاجتماع','meeting:research':'سلمى بتتكلم','meeting:writing':'ياسر بيتكلم','meeting:review':'أحمد بتتكلم',split:'تقسيم الشغل','work:research':'سلمى بتدور','work:writing':'ياسر بيكتب','work:review':'أحمد بتراجع','review:research':'مراجعة جزء سلمى','review:writing':'مراجعة جزء ياسر','review:review':'مراجعة جزء أحمد',image:'صورة',final:'لمّ النتيجة',done:'خلص'};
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
