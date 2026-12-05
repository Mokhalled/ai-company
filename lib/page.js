// The two pages: sign-in and the app itself.
import { VOICE_JS, VOICE_CSS } from './voice.js';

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

export const appPage = () => shell('شركة الذكاء الاصطناعي', `
<main>
  <h1>شركة الذكاء الاصطناعي</h1>
  <p class="sub">اكتب المهمة أو اتكلم، واضغط زر واحد. الفريق يقسّمها وينفّذها ويراجعها ويعطيك النتيجة.</p>

  <div class="card">
    <label for=t>ما المهمة التي تريدها؟</label>
    <textarea id=t placeholder="مثال: خطة تسويق مختصرة لمتجر ملابس صغير في الإسكندرية"></textarea>
    <div class="row">
      <button id=mic class="mic" type="button" hidden>🎤 اتكلم</button>
      <button id=b>ابدأ المهمة</button>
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
    <a href="/rooms">غرفة الاجتماع</a> · <a href="/report">التقرير اليومي للفريق</a>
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

$('b').onclick = async () => {
  const task = $('t').value.trim();
  if (!task) { $('st').textContent = 'اكتب المهمة أولًا أو اتكلم بالميكروفون.'; $('t').focus(); return; }
  $('b').disabled = true; $('st').textContent = 'الفريق يعمل الآن… قد يأخذ من ٢٠ إلى ٦٠ ثانية.';
  $('log').innerHTML = ''; $('res').textContent = ''; $('out').hidden = true;
  try {
    const r = await fetch('/api/run', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ task }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { show(j.error || ('فشل الطلب (HTTP ' + r.status + ')'), true); $('st').textContent = ''; return; }
    (j.events || []).forEach(e => {
      const d = document.createElement('div');
      d.className = 'ev ' + (cls[e.stage] || '');
      d.textContent = (e.who ? e.who + ': ' : '') + e.msg;
      $('log').appendChild(d);
    });
    show(j.result || 'لم يرجع الفريق نتيجة.');
    $('st').textContent = 'تم. النتيجة في الأسفل.';
    $('out').scrollIntoView({ behavior:'smooth', block:'start' });
  } catch (err) {
    show('تعذر الاتصال. جرّب مرة أخرى. (' + err.message + ')', true);
    $('st').textContent = '';
  } finally {
    $('b').disabled = false;
  }
};
</script>`);
