// صفحة رفع الشغل لمحمد: بوابتها الخاصة، ومفيش فيها غير مهامه هو.
// مبتعرضش شغل حد تاني، ومبتشغّلش أي مهمة، ومبتغيّرش أي حاجة.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const css = `
*{box-sizing:border-box}
body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;color:#111827;margin:0;padding:16px}
main{max-width:620px;margin:0 auto}
h1{font-size:1.25rem;margin:0 0 4px}
.sub{color:#5c6577;font-size:.9rem;margin:0 0 16px}
.card{background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(16,24,40,.1);padding:14px;margin-bottom:12px}
label{display:block;font-weight:600;margin:12px 0 6px;font-size:.92rem}
textarea,input[type=file]{width:100%;font:inherit;padding:10px;border:1px solid #c9ced6;border-radius:10px;background:#fcfcfd}
textarea{height:150px;resize:vertical}
button{padding:12px 20px;font:inherit;font-weight:700;border:0;border-radius:10px;background:#2563eb;color:#fff;width:100%;margin-top:14px}
button:disabled{opacity:.6}
.task{border:1px solid #e6e9f0;border-radius:12px;padding:10px;margin-bottom:8px;cursor:pointer;display:block}
.task input{margin-inline-end:8px}
.task.sel{border-color:#2563eb;background:#eff6ff}
.t{font-weight:600;font-size:.95rem}
.muted{color:#5c6577;font-size:.85rem}
.ok{background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;border-radius:10px;padding:12px;margin-bottom:12px}
.bad{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:12px;margin-bottom:12px}
.out{display:flex;justify-content:space-between;align-items:center;font-size:.85rem;color:#5c6577;margin-top:12px}
.out a{color:#2563eb;text-decoration:none}
`;

const shell = (body) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>رفع الشغل</title><style>${css}</style></head><body><main>${body}</main></body></html>`;

export const loginPage = (msg = '', who = 'محمد', base = '/m') => shell(`
<h1>رفع الشغل</h1>
<p class="sub">الصفحة دي لـ ${esc(who)} بس. اكتب كلمة المرور اللي وصلتك.</p>
${msg ? `<div class="bad">${esc(msg)}</div>` : ''}
<div class="card">
  <form method="post" action="${esc(base)}/login">
    <label for="p">كلمة المرور</label>
    <input id="p" name="password" type="password" autocomplete="current-password" required style="width:100%;font:inherit;padding:10px;border:1px solid #c9ced6;border-radius:10px">
    <button type="submit">دخول</button>
  </form>
</div>`);

export const setupPage = ({ token = '', msg = '', ok = false }) => shell(`
<h1>اختار كلمة السر</h1>
<p class="sub">كلمة السر دي بتاعتك إنت. مفيش حد غيرك يعرفها.</p>
${msg ? `<div class="${ok ? 'ok' : 'bad'}">${esc(msg)}</div>` : ''}
${ok ? '' : `<div class="card">
  <form method="post" action="/m/setup">
    <input type="hidden" name="t" value="${esc(token)}">
    <label for="p1">كلمة السر الجديدة</label>
    <input id="p1" name="password" type="password" autocomplete="new-password" minlength="8" required style="width:100%;font:inherit;padding:10px;border:1px solid #c9ced6;border-radius:10px">
    <label for="p2">اكتبها تاني</label>
    <input id="p2" name="password2" type="password" autocomplete="new-password" minlength="8" required style="width:100%;font:inherit;padding:10px;border:1px solid #c9ced6;border-radius:10px">
    <button type="submit">حفظ</button>
  </form>
</div>`}`);

export const uploadPage = ({ tasks = [], done = '', error = '', who = 'محمد', role = 'عضو فريق', base = '/m' }) => shell(`
<h1>رفع الشغل</h1>
<p class="sub">اختار المهمة، اكتب النتيجة، وارفع ملف أو صورة لو فيه.</p>
${done ? `<div class="ok">تم الرفع. النتيجة ظهرت باسمك على صفحة المهمة.</div>` : ''}
${error ? `<div class="bad">${esc(error)}</div>` : ''}
${tasks.length ? `<form method="post" action="${esc(base)}/submit" enctype="multipart/form-data" id="f">
  <div class="card">
    <div class="muted" style="margin-bottom:8px">المهام اللي مستنياك (${tasks.length})</div>
    ${tasks.map((t, i) => `<label class="task" data-job="${esc(t.job)}">
      <input type="radio" name="job" value="${esc(t.job)}" ${i === 0 ? 'checked' : ''}>
      <span class="t">${esc(t.task)}</span>
    </label>`).join('')}
  </div>
  <div class="card">
    <label for="text">النتيجة المكتوبة</label>
    <textarea id="text" name="text" placeholder="اكتب النتيجة هنا…"></textarea>
    <label for="file">ملف (اختياري)</label>
    <input id="file" name="file" type="file">
    <label for="image">صورة (اختياري)</label>
    <input id="image" name="image" type="file" accept="image/*">
    <button type="submit" id="s">ارفع النتيجة</button>
    <div class="muted" id="hint" style="margin-top:8px"></div>
  </div>
</form>
<script>
const f=document.getElementById('f'), s=document.getElementById('s'), hint=document.getElementById('hint');
document.querySelectorAll('.task').forEach(l=>l.addEventListener('click',()=>{
  document.querySelectorAll('.task').forEach(x=>x.classList.remove('sel'));
  l.classList.add('sel');
}));
f.addEventListener('submit',()=>{s.disabled=true;hint.textContent='بيرفع… استنى شوية.';});
</script>` : `<div class="card"><div class="muted">مفيش مهام مستنياك دلوقتي.</div></div>`}
<div class="out"><span>${esc(who)} · ${esc(role)}</span><a href="${esc(base)}/logout">خروج</a></div>`);
