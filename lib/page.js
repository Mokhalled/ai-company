// The two pages: sign-in and the app itself.
const shell = (title, body) => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
body{font-family:system-ui;max-width:820px;margin:20px auto;padding:0 14px;color:#111}
textarea{width:100%;height:90px;font:inherit;box-sizing:border-box;padding:10px}
button{padding:10px 18px;font:inherit;cursor:pointer}
button:disabled{opacity:.5;cursor:default}
.ev{padding:6px 9px;border-left:3px solid #ccc;margin:4px 0;white-space:pre-wrap;font-size:14px;background:#fafafa}
.meeting{border-color:#69c}.split{border-color:#c96}.work{border-color:#6a6}.review{border-color:#a6a}.final{border-color:#333}
pre{white-space:pre-wrap;background:#f5f5f5;padding:12px;border-radius:4px}
#st{color:#666;font-size:14px}.team{font-size:13px;color:#444;margin:8px 0}
.err{color:#b00}
</style>
${body}`;

export const loginPage = (msg = '') => shell('AI Company - sign in', `
<h2>AI Company</h2>
<p>This one is private. Enter the password.</p>
<form method=post action=/api/login>
  <input type=password name=password placeholder=Password autofocus required style="width:100%;padding:10px;font:inherit;box-sizing:border-box">
  <p><button>Sign in</button></p>
</form>
${msg ? `<p class=err>${msg}</p>` : ''}`);

export const appPage = () => shell('AI Company', `
<h2>AI Company</h2>
<p style="font-size:14px"><a href="/rooms">غرفة الاجتماع</a> · <a href="/report">التقرير اليومي للفريق</a></p>
<div id=st></div>
<div class=team id=team></div>
<textarea id=t placeholder="Describe the task..."></textarea>
<p><button id=b>Start</button></p>
<h3 id=stage></h3>
<div id=log></div>
<h3>Result</h3>
<pre id=res>-</pre>
<script>
const $ = i => document.getElementById(i);
const cls = {meeting:'meeting',split:'split',work:'work',review:'review',final:'final'};
$('b').onclick = async () => {
  const task = $('t').value.trim();
  if (!task) return;
  $('b').disabled = true; $('res').textContent = '...'; $('log').innerHTML = ''; $('stage').textContent = 'Working: meeting, split, parts, review, final. This takes 10-30 seconds.';
  try {
    const r = await fetch('/api/run', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ task }) });
    const j = await r.json();
    if (!r.ok) { $('res').textContent = j.error || ('HTTP ' + r.status); $('stage').textContent = ''; return; }
    $('stage').textContent = 'Stage: done';
    (j.events || []).forEach(e => {
      const d = document.createElement('div');
      d.className = 'ev ' + (cls[e.stage] || '');
      d.textContent = (e.who ? e.who + ': ' : '') + e.msg;
      $('log').appendChild(d);
    });
    $('res').textContent = j.result || '';
  } catch (err) {
    $('res').textContent = 'Request failed: ' + err.message;
  } finally {
    $('b').disabled = false;
  }
};
</script>`);
