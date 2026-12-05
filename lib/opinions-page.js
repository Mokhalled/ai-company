// صفحة /admin/opinions: طلبات الآراء الخارجية المعلّقة + لصق الإجابة
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (ms) => new Date(Number(ms) || Date.now()).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });

export function opinionsPage({ rows = [] } = {}) {
  const pending = rows.filter(r => r.status !== 'answered');
  const done = rows.filter(r => r.status === 'answered').slice(0, 10);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>الآراء الخارجية</title>
<style>
body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;color:#111827;margin:0 auto;padding:14px;max-width:720px}
.card{background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(16,24,40,.1);padding:14px;margin-bottom:10px}
.nav{display:flex;gap:10px;flex-wrap:wrap;font-size:13px;margin-bottom:10px}a{color:#2563eb;text-decoration:none}
.h{font-size:14px;font-weight:700;margin-bottom:6px}.muted{color:#94a3b8;font-size:11.5px}
.row{border-top:1px solid #f1f5f9;padding:10px 0;font-size:13px;line-height:1.6}.row:first-child{border-top:0}
.id{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#475569;background:#eef2f7;border-radius:6px;padding:2px 6px}
textarea{width:100%;min-height:110px;border:1px solid #d7dbe3;border-radius:10px;padding:10px;font:inherit;font-size:13px;margin-top:8px}
button{background:#0f3d3e;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-weight:700;font-family:inherit;margin-top:8px}
.pill{font-size:11px;border-radius:999px;padding:2px 8px;background:#fef3c7;color:#92400e}.pill.ok{background:#dcfce7;color:#166534}
</style></head><body>
<div class="nav"><a href="/">الرئيسية</a><a href="/projects">المشاريع</a><a href="/meeting">الاجتماع</a><a href="/admin/opinions">الآراء الخارجية</a></div>
<div class="card"><div class="h">طلبات رأي خارجي (${pending.length})</div>
<div class="muted">المشغّل بيفتح الصفحة دي، يقرأ الطلب، يسأل ChatGPT على حساب مجاني، ويلزق الإجابة. الإجابة بتظهر على صفحة المشروع بلافتة "رأي ChatGPT (حساب مجاني)" وتاريخها.</div>
${pending.length ? pending.map(r => `<div class="row">
  <div><span class="id">${esc(r.id)}</span> · <a href="/p?id=${encodeURIComponent(r.projectId)}">${esc(r.projectName || r.projectId || 'بدون مشروع')}</a> <span class="pill">معلّق</span></div>
  <div style="margin-top:6px">${esc(r.question || '(من غير سؤال محدد)')}</div>
  <div class="muted">اتطلب: ${esc(when(r.at))} · مشروع: <span class="id">${esc(r.projectId || '-')}</span></div>
  <form method="post" action="/api/opinions">
    <input type="hidden" name="do" value="answer"><input type="hidden" name="id" value="${esc(r.id)}">
    <textarea name="text" placeholder="الصق هنا الإجابة زي ما رجعت بالحرف…"></textarea>
    <button type="submit">حطّ الإجابة على المشروع</button>
  </form>
</div>`).join('') : '<div class="muted">مفيش طلبات معلّقة.</div>'}
</div>
<div class="card"><div class="h">آخر اللي اتجاوب</div>
${done.length ? done.map(r => `<div class="row"><span class="id">${esc(r.id)}</span> · ${esc(r.projectName || r.projectId)} <span class="pill ok">تم</span><div class="muted">${esc(when(r.answeredAt))}</div></div>`).join('') : '<div class="muted">لسه مفيش.</div>'}
</div>
</body></html>`;
}
