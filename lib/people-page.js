// صفحة لكل واحد في الشركة، وصفحة لكل فريق: الأدوات بالاسم، اللي اتعمل، والملفات.
import { TEAMS } from './rooms.js';
import { ID, person, avatar } from './identity.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => esc(String(s || '').replace(/[*#`_]{1,3}/g, '').replace(/\s+/g, ' ').trim().slice(0, n));
const head = (title) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>
*{box-sizing:border-box}body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f8;color:#111827;margin:0;padding:14px;max-width:720px;margin:0 auto}
a{color:#2563eb;text-decoration:none}.shot{width:100%;max-width:360px;border-radius:10px;border:1px solid #e6e9f0;margin-top:8px;display:block}
.card{background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(16,24,40,.1);padding:14px;margin-bottom:10px}
.nav{display:flex;gap:10px;flex-wrap:wrap;font-size:13px;margin-bottom:10px}
.hero{display:flex;gap:12px;align-items:center}.pic{width:64px;height:64px;border-radius:50%;background:#eef2f7;display:flex;align-items:center;justify-content:center;font-size:32px}
.nm{font-size:18px;font-weight:700}.rl{font-size:12px;color:#6b7280}.id{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#94a3b8}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.chip{font-size:11px;background:#eef2f7;color:#334155;border-radius:999px;padding:4px 10px}
.chip.on{background:#dcfce7;color:#166534}.h{font-size:13px;font-weight:700;margin-bottom:8px}
.item{border-top:1px solid #f1f5f9;padding:8px 0;font-size:13px;line-height:1.6}.item:first-of-type{border-top:0}
.muted{color:#94a3b8;font-size:11.5px}.btn{display:inline-block;background:#2563eb;color:#fff;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:700;margin-top:6px}
pre{white-space:pre-wrap;font-family:inherit;font-size:13px;line-height:1.7;margin:0}
</style></head><body>`;

export function agentPage({ id, steps = [], rooms = null, lastJob = '' }) {
  const p = person(id);
  const mine = steps.filter(s => s.team === id);
  const worked = mine.filter(s => s.key.startsWith('work:'));
  const reviewed = mine.filter(s => s.key.startsWith('review:'));
  const meeting = mine.filter(s => s.key.startsWith('meeting:'));
  const done = (rooms && rooms.teams && rooms.teams[id] && rooms.teams[id].done) || [];
  const state = worked.length ? 'شغال' : (done.length ? 'جاهز' : 'مستني شغل');
  const img = (mine.find(s => s.key === 'review:image') || {}).data || null;
  return head(p.name) + `
<div class="nav"><a href="/">الرئيسية</a><a href="/rooms">الغرف</a>${TEAMS.map(t => `<a href="/team?id=${t.id}">${esc(ID[t.id].name)}</a>`).join('')}</div>
<div class="card"><div class="hero"><div class="pic">${avatar(p, 46)}</div><div>
<div class="nm">${esc(p.name)}</div><div class="rl">${esc(p.role)}</div><div class="id">ID · #${esc(p.num)}</div>
<div class="chips"><span class="chip ${state === 'شغال' ? 'on' : ''}">${state}</span>${(p.tools || []).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
</div></div></div>

<div class="card"><div class="h">اقتراحات ${esc(p.name)}</div>
${mine.length ? mine.slice(-3).map(s => `<div class="item">${clip(s.data && s.data.text, 220)}</div>`).join('') : '<div class="muted">لسه مفيش اقتراحات مسجّلة.</div>'}</div>

<div class="card"><div class="h">اللي أنتجه</div>
${worked.length ? worked.map(s => `<div class="item"><b>${esc((s.data && s.data.title) || 'شغل')}</b><div class="muted">الأداة: ${esc((s.data && s.data.provider) || '—')}</div>${clip(s.data && s.data.text, 260)}</div>`).join('') : '<div class="muted">مفيش شغل مسجّل لسه.</div>'}
${img && img.ok ? `<div class="item"><b>صورة عملها</b><div class="muted">${esc(String(img.model || '').replace('@cf/','Workers AI · '))}</div><img class="shot" src="/api/img?job=${encodeURIComponent(lastJob)}" alt="صورة المهمة"><a class="btn" href="/api/img?job=${encodeURIComponent(lastJob)}&download=1">نزّل الصورة</a></div>` : img && !img.ok ? `<div class="muted">حاول يعمل صورة بس مش اتوفقت: ${esc(img.why || '')}</div>` : ''}
${lastJob ? `<a class="btn" href="/api/file?job=${encodeURIComponent(lastJob)}">نزّل ملف المهمة</a>` : ''}</div>

${reviewed.length ? `<div class="card"><div class="h">مراجعات</div>${reviewed.map(s => `<div class="item">${clip(s.data && s.data.text, 200)}</div>`).join('')}</div>` : ''}
${meeting.length ? `<div class="card"><div class="h">كلامه في الاجتماع</div>${meeting.map(s => `<div class="item">${clip(s.data && s.data.text, 200)}</div>`).join('')}</div>` : ''}
</body></html>`;
}

export function teamPage({ id, steps = [], rooms = null, lastJob = '', meeting = null }) {
  const t = person(id);
  const mine = steps.filter(s => s.team === id);
  const work = mine.find(s => s.key.startsWith('work:'));
  const img = (mine.find(s => s.key === 'review:image') || {}).data || null;
  const review = mine.find(s => s.key.startsWith('review:'));
  const done = (rooms && rooms.teams && rooms.teams[id] && rooms.teams[id].done) || [];
  return head('فريق ' + t.name) + `
<div class="nav"><a href="/">الرئيسية</a><a href="/rooms">الغرف</a><a href="/agent?id=${id}">${esc(t.name)}</a></div>
<div class="card"><div class="hero"><div class="pic">${t.pic}</div><div>
<div class="nm">${esc(t.role)}</div><div class="rl">المسؤول: ${esc(t.name)} · ID #${esc(t.num)}</div>
<div class="chips">${(t.tools || []).map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div></div></div></div>

<div class="card"><div class="h">مين عمل إيه</div>
${work ? `<div class="item"><b>${esc((work.data && work.data.title) || 'شغل')}</b><div class="muted">${esc(t.name)} · الأداة: ${esc((work.data && work.data.provider) || '—')}</div></div>` : '<div class="muted">لسه مفيش شغل في آخر مهمة.</div>'}
${review ? `<div class="item"><b>مراجعة</b><div class="muted">${esc((review.data && review.data.reviewer) || '')}</div>${clip(review.data && review.data.text, 220)}</div>` : ''}</div>

<div class="card"><div class="h">اللي الفريق خلّصه</div>
${done.length ? done.map(d => `<div class="item">${esc(d.title)} <span class="muted">· ${esc(d.at || '')}</span></div>`).join('') : '<div class="muted">مفيش حاجة مكتملة لسه.</div>'}
${img && img.ok ? `<div class="item"><b>صورة الفريق</b><img class="shot" src="/api/img?job=${encodeURIComponent(lastJob)}" alt="صورة المهمة"><a class="btn" href="/api/img?job=${encodeURIComponent(lastJob)}&download=1">نزّل الصورة</a></div>` : ''}
${lastJob ? `<a class="btn" href="/api/file?job=${encodeURIComponent(lastJob)}">نزّل الملف النهائي</a>` : ''}</div>

${meeting && meeting.topic ? `<div class="card"><div class="h">آخر اجتماع</div><div class="item"><b>${esc(meeting.topic)}</b><div class="muted">${esc(meeting.at || '')}</div>${clip(meeting.decision, 240)}</div></div>` : ''}
</body></html>`;
}
