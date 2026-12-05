// غرفة الاجتماع: the meeting room, each team's own room, the private room, the manager room.
import { TEAMS } from './rooms.js';
import { VOICE_JS, VOICE_CSS } from './voice.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const byName = (w) => TEAMS.find(t => t.name === w) || null;
const initial = (s) => String(s || '؟').trim().slice(0, 1);

const css = `
#nl-badge-frame{display:none!important}
:root{--accent:#2f6fed;--soft:#eaf1ff;--ink:#141b2d;--muted:#5c6577;--line:#e6e9f0;--bg:#f6f7fb;--card:#fff}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;background:var(--bg);color:var(--ink);line-height:1.85;font-size:16px;-webkit-text-size-adjust:100%}
main{max-width:760px;margin:0 auto;padding:22px 16px 56px}
.top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap}
.brand{font-weight:700;font-size:1.1rem}
.top a{color:var(--muted);text-decoration:none;font-size:.88rem}
nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 18px}
nav a{padding:9px 14px;border-radius:999px;color:var(--muted);text-decoration:none;font-size:.92rem;border:1px solid transparent}
nav a.on{background:var(--card);color:var(--accent);border-color:var(--line);font-weight:600}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;margin-bottom:16px}
h1{font-size:1.45rem;margin:0 0 4px;font-weight:700}
h2{font-size:1.05rem;margin:0;font-weight:600}
h3{font-size:.95rem;margin:0 0 6px;font-weight:600}
.sub{color:var(--muted);font-size:.95rem;margin:0 0 14px}
.head{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.av{width:42px;height:42px;border-radius:50%;background:var(--soft);color:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:1.05rem;flex:0 0 auto}
.name{font-weight:600;line-height:1.4}
.role{color:var(--muted);font-size:.9rem;line-height:1.6}
textarea,input[type=text]{width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:12px;font:inherit;background:#fbfcfe;color:inherit;line-height:1.7;margin-top:8px}
textarea{height:88px;resize:vertical}
textarea:focus,input[type=text]:focus{outline:2px solid var(--soft);border-color:var(--accent)}
button{padding:11px 18px;border:0;border-radius:12px;background:var(--accent);color:#fff;font:inherit;font-weight:600;cursor:pointer}
button:disabled{opacity:.5;cursor:default}
.ghost{background:var(--soft);color:var(--accent)}
.msg{display:flex;gap:10px;margin:16px 0;align-items:flex-start}
.msg .body{background:#f5f7fb;border-radius:14px;padding:10px 14px;flex:1 1 auto;min-width:0}
.msg.me{flex-direction:row-reverse}
.msg.me .body{background:var(--soft)}
.msg .who{font-weight:600;font-size:.92rem;margin-bottom:2px}
.dec{background:var(--soft);border:1px solid #d7e4ff;border-radius:14px;padding:16px;margin-top:18px}
.dec h3{color:var(--accent)}
ul{list-style:none;margin:6px 0 0;padding:0}
li{padding:10px 0;border-bottom:1px solid var(--line);font-size:.95rem}
li:last-child{border:0;padding-bottom:0}
.meta{color:var(--muted);font-size:.88rem}
.empty{color:var(--muted);font-size:.95rem;margin:10px 0 0}
a.plain{text-decoration:none;color:inherit;display:block}
.grid{display:grid;gap:14px}
@media(min-width:660px){.grid{grid-template-columns:1fr 1fr}}
.row{display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap}
.err{color:#b42318;font-size:.92rem}
hr{border:0;border-top:1px solid var(--line);margin:18px 0}
.row{display:flex;gap:10px;align-items:center;margin-top:12px}
.mic{background:var(--soft);color:var(--accent);flex:0 0 auto}
.mic.on{background:var(--accent);color:#fff}
.spk{background:#f3f5f9;color:var(--muted);font-size:.85rem;padding:6px 10px;font-weight:500}
${VOICE_CSS}`;

function avatarFor(name) {
  return `<span class="av">${esc(initial(name))}</span>`;
}

function meetingBlock(m) {
  if (!m) return `<div class="card"><h2>آخر اجتماع</h2><p class="empty">لا يوجد اجتماع بعد. اكتب موضوعًا في الأعلى وسيبدأ الفريق الاجتماع.</p></div>`;
  const msgs = m.msgs.map(x => `<div class="msg">${avatarFor(x.w)}<div class="body"><div class="who">${esc(x.w)}</div>${esc(x.t)}</div></div>`).join('');
  return `<div class="card">
    <h2>آخر اجتماع</h2>
    <p class="meta">${esc(m.at)}</p>
    <h3 style="font-size:1.05rem;margin:6px 0 4px">${esc(m.topic)}</h3>
    ${msgs}
    <div class="dec"><h3>قرار الاجتماع</h3>${esc(m.decision)}</div>
  </div>`;
}

function teamsBlock(rooms) {
  return `<div class="grid">` + TEAMS.map(t => {
    const s = rooms.teams[t.id];
    const working = s.task ? `<div class="role">يعمل الآن على: ${esc(s.task)}</div>` : `<div class="role">لا يعمل على شيء الآن</div>`;
    const done = s.done.length
      ? `<ul>${s.done.map(d => `<li>${esc(d.title)} <span class="meta">· ${esc(d.at)}</span></li>`).join('')}</ul>`
      : `<p class="empty">لم يُنهِ شيئًا بعد.</p>`;
    return `<a class="plain" href="/rooms?view=team&team=${t.id}"><div class="card">
      <div class="head">${avatarFor(t.name)}<div><div class="name">${esc(t.name)}</div><div class="role">${esc(t.team)}</div></div></div>
      ${working}
      <hr>
      <div class="meta">أنهى مؤخرًا</div>
      ${done}
    </div></a>`;
  }).join('') + `</div>`;
}

function teamBlock(team, rooms, meeting, note) {
  const s = rooms.teams[team.id];
  const mine = meeting ? meeting.msgs.filter(x => x.w === team.name) : [];
  const said = mine.length
    ? mine.map(x => `<div class="msg">${avatarFor(team.name)}<div class="body">${esc(x.t)}</div></div>`).join('')
    : `<p class="empty">لم يتكلم في آخر اجتماع.</p>`;
  const done = s.done.length
    ? `<ul>${s.done.map(d => `<li>${esc(d.title)} <span class="meta">· ${esc(d.at)}</span></li>`).join('')}</ul>`
    : `<p class="empty">لم يُنهِ شيئًا بعد.</p>`;
  return `<div class="card">
    <div class="head">${avatarFor(team.name)}<div><div class="name">${esc(team.name)}</div><div class="role">${esc(team.team)}</div></div></div>
    <div class="role">${esc(team.role)}</div>
    <hr>
    <div class="meta">${s.task ? 'يعمل الآن على: ' + esc(s.task) : 'لا يعمل على شيء الآن'}</div>
    <div class="meta" style="margin-top:12px">أنهى مؤخرًا</div>
    ${done}
  </div>
  <div class="card">
    <h2>توجيه المدير لهذا الفريق</h2>
    <p class="role">اكتب ما تريد أن يلتزم به ${esc(team.name)} في الاجتماعات القادمة.</p>
    <form method="post" action="/api/note">
      <input type="hidden" name="scope" value="team">
      <input type="hidden" name="team" value="${team.id}">
      <textarea name="text" placeholder="توجيهك لـ${esc(team.name)}">${esc(note)}</textarea>
      <div class="row"><button>حفظ التوجيه</button></div>
    </form>
  </div>
  <div class="card">
    <h2>آخر ما قاله في الاجتماع</h2>
    ${said}
  </div>`;
}

function memoryBlock(memory) {
  const mem = memory || { teams: {}, prefs: [] };
  const teamLines = TEAMS.map(t => {
    const lines = (mem.teams && mem.teams[t.id]) || [];
    return `<li><b>${esc(t.name)}</b>${lines.length ? ' — ' + lines.map(esc).join(' · ') : ' — <span class="meta">لا شيء محفوظ بعد</span>'}</li>`;
  }).join('');
  const prefs = (mem.prefs || []).length
    ? `<ul>${mem.prefs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
    : '<p class="empty">لا توجيهات محفوظة بعد.</p>';
  return `<div class="card">
    <h2>ذاكرة الفريق</h2>
    <p class="role">سطر قصير لكل فريق عن آخر شغل، وتوجيهاتك الدائمة. الفرق تقرأها قبل كل مهمة، فما تبدأش من الصفر.</p>
    <div class="meta" style="margin-top:10px">الفرق</div>
    <ul>${teamLines}</ul>
    <div class="meta" style="margin-top:12px">توجيهاتك المحفوظة</div>
    ${prefs}
    <form method="post" action="/api/memory-clear">
      <div class="row"><button class="ghost" type="submit">امسح الذاكرة</button></div>
    </form>
  </div>`;
}

function managerBlock(manager, meeting, memory) {
  return `<div class="card">
    <h2>غرفة المدير</h2>
    <p class="role">هذه الغرفة لك وحدك. ما تكتبه هنا يذهب إلى الفرق في كل اجتماع.</p>
    <form method="post" action="/api/note">
      <input type="hidden" name="scope" value="manager">
      <textarea name="text" placeholder="توجيهاتك العامة للفرق">${esc(manager.notes)}</textarea>
      <div class="row"><button>حفظ</button></div>
    </form>
  </div>
  <div class="card">
    <h2>آخر قرار</h2>
    ${meeting ? `<p class="meta">${esc(meeting.at)} · ${esc(meeting.topic)}</p><div class="dec">${esc(meeting.decision)}</div>` : '<p class="empty">لا يوجد قرار بعد.</p>'}
  </div>
  ${memoryBlock(memory)}`;
}

function bubble(m) {
  const mine = m.r === 'u';
  const who = mine ? 'أنت' : 'المساعد';
  const spk = mine ? '' : ' <button class="spk" type="button" title="اسمع الرد">🔊</button>';
  return `<div class="msg ${mine ? 'me' : ''}">${avatarFor(who)}<div class="body"><div class="who">${who}</div><span class="t">${esc(m.t)}</span>${spk}</div></div>`;
}

function privateBlock(msgs) {
  const list = (msgs || []).length
    ? msgs.map(bubble).join('')
    : '<p class="empty">لا رسائل بعد. اكتب في الأسفل أو اتكلم وسيرد المساعد.</p>';
  return `<div class="card">
    <h2>غرفتي الخاصة</h2>
    <p class="role">محادثة بينك وبين المساعد فقط. ما تكتبه هنا لا يذهب إلى الفرق، ولا يظهر في الاجتماعات ولا في التقرير.</p>
    <div id="pvt" style="margin-top:10px">${list}</div>
    <textarea id="ptext" placeholder="اكتب رسالتك للمساعد أو اتكلم..."></textarea>
    <div class="row">
      <button id="psend">إرسال</button>
      <button id="pmic" class="mic" type="button" hidden>🎤 اتكلم</button>
    </div>
    <div id="pst" class="meta"></div>
  </div>`;
}

export function roomsPage({ rooms, meeting, manager, privateMsgs = [], memory = null, view = 'meeting', teamId = '' }) {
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
  else if (view === 'manager') body = managerBlock(manager, meeting, memory);
  else body = `<div class="card">
      <h2>اطلب اجتماع</h2>
      <p class="role">اكتب الموضوع، وسيتكلم سلمى وياسر وأحمد، ثم يرد كل واحد على الثاني، ثم يخرج قرار.</p>
      <input type="text" id="topic" placeholder="موضوع الاجتماع...">
      <div class="row"><button id="go">ابدأ الاجتماع</button><span id="st" class="meta"></span></div>
    </div>
    <div id="live"></div>
    ${meetingBlock(meeting)}`;

  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>غرفة الاجتماع</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${css}</style></head>
<body><main>
<div class="top"><span class="brand">غرفة الاجتماع</span><span><a href="/">الصفحة الرئيسية</a> · <a href="/report">التقرير اليومي</a></span></div>
<nav>${nav}</nav>
${body}
</main>
<script>${VOICE_JS}</script>
<script>
const $ = i => document.getElementById(i);
const esc2 = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const av = n => '<span class="av">' + esc2(String(n || '؟').trim().slice(0,1)) + '</span>';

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
  $('pst').textContent = 'المساعد يكتب...';
  const add = (who, mine, t) => {
    const d = document.createElement('div');
    d.className = 'msg' + (mine ? ' me' : '');
    d.innerHTML = av(who) + '<div class="body"><div class="who">' + who + '</div><span class="t">' + esc2(t) + '</span>' + (mine ? '' : ' <button class="spk" type="button" title="اسمع الرد">🔊</button>') + '</div>';
    const e = $('pvt').querySelector('.empty');
    if (e) e.remove();
    $('pvt').appendChild(d);
  };
  add('أنت', true, text);
  box.value = '';
  try {
    const r = await fetch('/api/private', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    const j = await r.json();
    if (!r.ok) { $('pst').textContent = j.error || ('HTTP ' + r.status); return; }
    add('المساعد', false, j.reply);
    $('pst').textContent = '';
  } catch (e) {
    $('pst').textContent = 'فشل الطلب: ' + e.message;
  } finally { ps.disabled = false; }
};

const go = $('go');
if (go) go.onclick = async () => {
  const topic = $('topic').value.trim();
  if (!topic) return;
  go.disabled = true;
  $('st').textContent = 'الاجتماع جارٍ... كل واحد يتكلم ثم يرد ثم يُكتب القرار. قد يأخذ 20-40 ثانية.';
  try {
    const r = await fetch('/api/meeting', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic }) });
    const j = await r.json();
    if (!r.ok) { $('st').textContent = j.error || ('HTTP ' + r.status); return; }
    $('st').textContent = 'انتهى الاجتماع.';
    const msgs = (j.msgs || []).map(m => '<div class="msg">' + av(m.w) + '<div class="body"><div class="who">' + esc2(m.w) + '</div>' + esc2(m.t) + '</div></div>').join('');
    $('live').innerHTML = '<div class="card"><h2>الاجتماع الحالي</h2><p class="meta">' + esc2(j.at || '') + '</p><h3 style="font-size:1.05rem;margin:6px 0 4px">' + esc2(j.topic) + '</h3>' + msgs + '<div class="dec"><h3>قرار الاجتماع</h3>' + esc2(j.decision) + '</div></div>';
  } catch (e) {
    $('st').textContent = 'فشل الطلب: ' + e.message;
  } finally { go.disabled = false; }
};
</script>
</body></html>`;
}
