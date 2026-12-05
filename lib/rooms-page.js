// غرفة الاجتماع: the meeting room, each team's own room, and the manager's room.
import { TEAMS } from './rooms.js';
import { VOICE_JS, VOICE_CSS } from './voice.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const css = `
#nl-badge-frame{display:none!important}
body{font-family:Tahoma,Arial,sans-serif;background:#f4f6f8;margin:0;color:#222}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:1.35rem;margin:8px 0 4px}
h2{font-size:1.05rem;margin:18px 0 8px}
nav{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}
nav a{padding:7px 12px;border-radius:8px;background:#fff;color:#1e3a8a;text-decoration:none;font-size:.9rem;box-shadow:0 1px 2px #0001}
nav a.on{background:#2563eb;color:#fff}
.card{background:#fff;border-radius:10px;padding:12px 14px;margin-bottom:10px;box-shadow:0 1px 2px #0001}
.who{background:#e0e7ff;color:#1e3a8a;border-radius:12px;padding:1px 10px;font-size:.82rem;white-space:nowrap}
.meta{color:#666;font-size:.82rem}
.msg{margin:8px 0;line-height:1.5}
textarea,input[type=text]{width:100%;box-sizing:border-box;padding:9px;border:1px solid #ccc;border-radius:8px;font:inherit;margin:6px 0}
textarea{height:70px}
button{padding:9px 14px;border:0;border-radius:8px;background:#2563eb;color:#fff;font:inherit;cursor:pointer}
button:disabled{opacity:.5}
.empty{color:#777;font-size:.9rem}
.dec{background:#eef7ee;border-right:4px solid #3a3;border-radius:8px;padding:10px 12px;margin-top:10px}
ul{list-style:none;padding:0;margin:6px 0}
li{font-size:.92rem;padding:4px 0;border-bottom:1px solid #f0f0f0}
li:last-child{border:0}
a.team{display:block;text-decoration:none;color:#111}
.row{display:flex;gap:10px;align-items:center;margin-top:8px}
${VOICE_CSS}
.state{font-size:.85rem;color:#1e3a8a}
.err{color:#b00;font-size:.9rem}
.msg.me .who{background:#dcfce7;color:#166534}
.msg.ai .who{background:#e0e7ff;color:#1e3a8a}
`;

function meetingBlock(m) {
  if (!m) return '<div class="card"><p class="empty">لا يوجد اجتماع بعد. اكتب موضوعًا في الأعلى وسيبدأ الفريق الاجتماع.</p></div>';
  const msgs = m.msgs.map(x => `<div class="msg"><span class="who">${esc(x.w)}</span> ${esc(x.t)}</div>`).join('');
  return `<div class="card">
    <div class="meta">آخر اجتماع · ${esc(m.at)}</div>
    <h2 style="margin-top:6px">${esc(m.topic)}</h2>
    ${msgs}
    <div class="dec"><strong>قرار الاجتماع:</strong><br>${esc(m.decision)}</div>
  </div>`;
}

function teamsBlock(rooms) {
  return TEAMS.map(t => {
    const s = rooms.teams[t.id];
    const working = s.task ? `<div class="state">يعمل الآن على: ${esc(s.task)}</div>` : '<div class="state">لا يعمل على شيء الآن</div>';
    const done = s.done.length
      ? `<ul>${s.done.map(d => `<li>${esc(d.title)} <span class="meta">· ${esc(d.at)}</span></li>`).join('')}</ul>`
      : '<p class="empty">لم يُنهِ شيئًا بعد.</p>';
    return `<a class="team" href="/rooms?view=team&team=${t.id}"><div class="card">
      <h2 style="margin:0 0 6px">${t.icon} ${esc(t.name)} <span class="meta">· ${esc(t.team)}</span></h2>
      ${working}
      <div class="meta" style="margin-top:8px">أنهى مؤخرًا:</div>
      ${done}
    </div></a>`;
  }).join('');
}

function teamBlock(team, rooms, meeting, note) {
  const s = rooms.teams[team.id];
  const mine = meeting ? meeting.msgs.filter(x => x.w === team.name) : [];
  const said = mine.length
    ? mine.map(x => `<div class="msg"><span class="who">${esc(team.name)}</span> ${esc(x.t)}</div>`).join('')
    : '<p class="empty">لم يتكلم في آخر اجتماع.</p>';
  const done = s.done.length ? `<ul>${s.done.map(d => `<li>${esc(d.title)} <span class="meta">· ${esc(d.at)}</span></li>`).join('')}</ul>` : '<p class="empty">لم يُنهِ شيئًا بعد.</p>';
  return `<div class="card">
    <h2 style="margin:0 0 6px">${team.icon} ${esc(team.name)} <span class="meta">· ${esc(team.team)}</span></h2>
    <div class="meta">${esc(team.role)}</div>
    <div class="state" style="margin-top:8px">${s.task ? 'يعمل الآن على: ' + esc(s.task) : 'لا يعمل على شيء الآن'}</div>
    <div class="meta" style="margin-top:10px">أنهى مؤخرًا:</div>${done}
    <h2>توجيه المدير لهذا الفريق</h2>
    <form method="post" action="/api/note">
      <input type="hidden" name="scope" value="team">
      <input type="hidden" name="team" value="${team.id}">
      <textarea name="text" placeholder="اكتب ما تريد أن يلتزم به هذا الفريق في الاجتماعات القادمة">${esc(note)}</textarea>
      <button>حفظ التوجيه</button>
    </form>
    <h2>آخر ما قاله في الاجتماع</h2>
    ${said}
  </div>`;
}

function managerBlock(manager, meeting) {
  return `<div class="card">
    <h2 style="margin:0 0 6px">غرفة المدير</h2>
    <div class="meta">هذه الغرفة لك وحدك. ما تكتبه هنا يُعطى للفرق في كل اجتماع.</div>
    <form method="post" action="/api/note">
      <input type="hidden" name="scope" value="manager">
      <textarea name="text" placeholder="توجيهاتك العامة للفرق">${esc(manager.notes)}</textarea>
      <button>حفظ</button>
    </form>
  </div>
  <div class="card">
    <h2 style="margin:0 0 6px">آخر قرار</h2>
    ${meeting ? `<div class="meta">${esc(meeting.at)} · ${esc(meeting.topic)}</div><div class="dec">${esc(meeting.decision)}</div>` : '<p class="empty">لا يوجد قرار بعد.</p>'}
  </div>`;
}

function bubble(m) {
  const mine = m.r === 'u';
  const spk = mine ? '' : ' <button class="spk" type="button" title="اسمع الرد">🔊</button>';
  return `<div class="msg ${mine ? 'me' : 'ai'}"><span class="who">${mine ? 'أنت' : 'المساعد'}</span> <span class="t">${esc(m.t)}</span>${spk}</div>`;
}

function privateBlock(msgs) {
  const list = (msgs || []).length
    ? msgs.map(bubble).join('')
    : '<p class="empty">لا رسائل بعد. اكتب في الأسفل أو اتكلم وسيرد المساعد.</p>';
  return `<div class="card">
    <h2 style="margin:0 0 6px">غرفتي الخاصة</h2>
    <div class="meta">محادثة بينك وبين المساعد فقط. ما تكتبه هنا لا يذهب إلى الفرق، ولا يظهر في الاجتماعات ولا في التقرير.</div>
    <div id="pvt" style="margin-top:10px">${list}</div>
    <textarea id="ptext" placeholder="اكتب رسالتك للمساعد أو اتكلم..."></textarea>
    <div class="row">
      <button id="pmic" class="mic" type="button" hidden>🎤 اتكلم</button>
      <button id="psend">إرسال</button>
    </div>
    <div id="pst" class="meta"></div>
  </div>`;
}

export function roomsPage({ rooms, meeting, manager, privateMsgs = [], view = 'meeting', teamId = '' }) {
  const team = TEAMS.find(t => t.id === teamId);
  const nav = [
    ['meeting', 'غرفة الاجتماع'],
    ['teams', 'غرف الفرق'],
    ['private', 'غرفتي الخاصة'],
    ['manager', 'غرفة المدير'],
  ].map(([v, label]) => `<a href="/rooms?view=${v}" class="${view === v || (view === 'team' && v === 'teams') ? 'on' : ''}">${label}</a>`).join('');

  let body;
  if (view === 'teams') body = teamsBlock(rooms);
  else if (view === 'team' && team) body = teamBlock(team, rooms, meeting, manager.teams[team.id]);
  else if (view === 'private') body = privateBlock(privateMsgs);
  else if (view === 'manager') body = managerBlock(manager, meeting);
  else body = `<div class="card">
      <h2 style="margin:0 0 6px">اطلب اجتماعًا</h2>
      <div class="meta">اكتب الموضوع، وستجتمع الفرق الثلاثة: كل فريق يقول رأيه، ثم يرد على الآخرين، ثم يخرج قرار.</div>
      <input type="text" id="topic" placeholder="موضوع الاجتماع..." />
      <button id="go">ابدأ الاجتماع</button>
      <div id="st" class="meta"></div>
    </div>
    <div id="live"></div>
    ${meetingBlock(meeting)}`;

  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>غرفة الاجتماع</title><style>${css}</style></head>
<body><main>
<h1>غرفة الاجتماع</h1>
<div class="meta"><a href="/" style="color:#2563eb">← الصفحة الرئيسية</a> · <a href="/report" style="color:#2563eb">التقرير اليومي</a></div>
<nav>${nav}</nav>
${body}
</main>
<script>${VOICE_JS}</script>
<script>
const $ = i => document.getElementById(i);
const pm = $('pmic');
if (pm) {
  if (VI.canListen) pm.hidden = false;
  pm.onclick = () => VI.listen(pm, t => {
    const b = $('ptext');
    b.value = (b.value.trim() ? b.value.trim() + ' ' : '') + t;
  }, s => { $('pst').textContent = s; });
}
document.addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('.spk') : null;
  if (!b) return;
  const box = b.closest('.msg');
  const t = box ? box.querySelector('.t') : null;
  if (t) VI.speak(t.textContent, s => { if ($('pst')) $('pst').textContent = s; });
});
const ps = $('psend');
if (ps) ps.onclick = async () => {
  const box = $('ptext');
  const text = box.value.trim();
  if (!text) return;
  ps.disabled = true;
  $('pst').textContent = 'المساعد يكتب…';
  const esc2 = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const add = (who, cls, t) => {
    const d = document.createElement('div');
    d.className = 'msg ' + cls;
    d.innerHTML = '<span class="who">' + who + '</span> <span class="t">' + esc2(t) + '</span>' + (cls === 'ai' ? ' <button class="spk" type="button" title="اسمع الرد">🔊</button>' : '');
    const e = $('pvt').querySelector('.empty');
    if (e) e.remove();
    $('pvt').appendChild(d);
  };
  add('أنت', 'me', text);
  box.value = '';
  try {
    const r = await fetch('/api/private', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    const j = await r.json();
    if (!r.ok) { $('pst').textContent = j.error || ('HTTP ' + r.status); return; }
    add('المساعد', 'ai', j.reply);
    $('pst').textContent = '';
  } catch (e) {
    $('pst').textContent = 'فشل الطلب: ' + e.message;
  } finally { ps.disabled = false; }
};
const go = $('go');
if (go) go.onclick = async () => {
  const topic = $('topic').value.trim();
  if (!topic) return;
  go.disabled = true; $('st').textContent = 'الاجتماع جارٍ… كل فريق يتكلم ثم يرد ثم يُكتب القرار. قد يأخذ 20-40 ثانية.';
  try {
    const r = await fetch('/api/meeting', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic }) });
    const j = await r.json();
    if (!r.ok) { $('st').textContent = j.error || ('HTTP ' + r.status); return; }
    $('st').textContent = 'انتهى الاجتماع.';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const msgs = (j.msgs || []).map(m => '<div class="msg"><span class="who">' + esc(m.w) + '</span> ' + esc(m.t) + '</div>').join('');
    $('live').innerHTML = '<div class="card"><div class="meta">' + esc(j.at || '') + '</div><h2 style="margin-top:6px">' + esc(j.topic) + '</h2>' + msgs + '<div class="dec"><strong>قرار الاجتماع:</strong><br>' + esc(j.decision) + '</div></div>';
  } catch (e) {
    $('st').textContent = 'فشل الطلب: ' + e.message;
  } finally { go.disabled = false; }
};
</script>
</body></html>`;
}
