// Local dev server. On Vercel the same lib/ code runs through /api/* instead.
import './lib/env.js';
import http from 'node:http';
import { isAuthed, checkPassword, authCookie, runsToday, bumpRunsCookie, CAP } from './lib/auth.js';
import { appPage, loginPage } from './lib/page.js';
import { runTask, DEMO, team } from './lib/company.js';
import { readLog, appendLog, entriesForRun } from './lib/log.js';
import { reportPage } from './lib/report-page.js';

const send = (res, code, body, type = 'application/json', cookie) => {
  const headers = { 'content-type': type + '; charset=utf-8' };
  if (cookie) headers['set-cookie'] = Array.isArray(cookie) ? cookie : [cookie];
  res.writeHead(code, headers);
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');

  if (u.pathname === '/api/login') {
    if (req.method === 'POST') {
      let b = '';
      for await (const c of req) { b += c; if (b.length > 2000) break; }
      if (checkPassword(new URLSearchParams(b).get('password') || '')) {
        res.writeHead(303, { 'set-cookie': authCookie(), location: '/' });
        return res.end();
      }
      return send(res, 401, loginPage('Wrong password.'), 'text/html');
    }
    return send(res, 200, loginPage(), 'text/html');
  }

  if (!isAuthed(req)) {
    if (u.pathname.startsWith('/api/')) return send(res, 401, { error: 'locked' });
    res.writeHead(303, { location: '/api/login' });
    return res.end();
  }

  if (req.method === 'GET' && u.pathname === '/api/report-data') return send(res, 200, readLog(req));
  if (req.method === 'GET' && u.pathname === '/report') return send(res, 200, reportPage(), 'text/html');

  if (req.method === 'GET' && u.pathname === '/api/status') return send(res, 200, { demo: DEMO, runsToday: runsToday(req), dailyCap: CAP, providers: team() });

  if (req.method === 'POST' && u.pathname === '/api/run') {
    let b = '';
    for await (const c of req) { b += c; if (b.length > 20000) break; }
    let task = '';
    try { task = String(JSON.parse(b).task || '').trim(); } catch {}
    if (!task) return send(res, 400, { error: 'task required' });
    if (runsToday(req) >= CAP) return send(res, 429, { error: `Daily limit reached (${CAP} runs a day). Try again tomorrow.` });
    try {
      const out = await runTask(task.slice(0, 2000));
      return send(res, 200, out, 'application/json', [bumpRunsCookie(req), appendLog(req, entriesForRun(out, task))]);
    } catch (e) {
      return send(res, 500, { error: e.message }, 'application/json', bumpRunsCookie(req));
    }
  }

  if (req.method === 'GET') return send(res, 200, appPage(), 'text/html');
  send(res, 404, { error: 'not found' });
}).listen(process.env.PORT || 3000, () => console.log('AI company on :' + (process.env.PORT || 3000) + (DEMO ? ' (DEMO mode, no keys)' : ' providers: ' + team().map(p => p.id).join(','))));
