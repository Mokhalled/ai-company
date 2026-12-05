// Local dev server. On Vercel the same lib/ code runs through /api/* instead.
import './lib/env.js';
import http from 'node:http';
import { isAuthed, checkPassword, authCookie, runsToday, bumpRunsCookie, CAP } from './lib/auth.js';
import { appPage, loginPage } from './lib/page.js';
import { runTask, DEMO, team } from './lib/company.js';
import { readLog, appendLog, entriesForRun } from './lib/log.js';
import { reportPage } from './lib/report-page.js';
import { readRooms, readMeeting, readManager, managerCookie, meetingCookie, trimMeeting, meetingsToday, countCookie, MEETING_CAP, recordRun } from './lib/rooms.js';
import { roomsPage } from './lib/rooms-page.js';
import { discuss } from './lib/company.js';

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
  if (req.method === 'GET' && u.pathname === '/rooms') {
    return send(res, 200, roomsPage({ rooms: readRooms(req), meeting: readMeeting(req), manager: readManager(req), view: u.searchParams.get('view') || 'meeting', teamId: u.searchParams.get('team') || '' }), 'text/html');
  }
  if (req.method === 'POST' && u.pathname === '/api/meeting') {
    let b = '';
    for await (const c of req) { b += c; if (b.length > 8000) break; }
    let topic = '';
    try { topic = String(JSON.parse(b).topic || '').trim(); } catch {}
    if (!topic) return send(res, 400, { error: 'topic required' });
    if (meetingsToday(req) >= MEETING_CAP) return send(res, 429, { error: 'Daily meeting limit reached.' });
    try {
      const mgr = readManager(req);
      const out = await discuss(topic.slice(0, 300), { manager: mgr.notes, teamNotes: mgr.teams });
      return send(res, 200, out, 'application/json', [meetingCookie(trimMeeting(out)), countCookie(req)]);
    } catch (e) { return send(res, 500, { error: e.message }, 'application/json', [countCookie(req)]); }
  }
  if (req.method === 'POST' && u.pathname === '/api/note') {
    let b = '';
    for await (const c of req) { b += c; if (b.length > 8000) break; }
    const f = new URLSearchParams(b);
    const mgr = readManager(req);
    const text = String(f.get('text') || '').slice(0, 600);
    let back = '/rooms?view=manager';
    if (f.get('scope') === 'team') { const id = String(f.get('team') || ''); if (id in mgr.teams) mgr.teams[id] = text.slice(0, 300); back = '/rooms?view=team&team=' + encodeURIComponent(id); }
    else mgr.notes = text;
    res.writeHead(303, { 'set-cookie': managerCookie(mgr), location: back });
    return res.end();
  }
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
      return send(res, 200, out, 'application/json', [bumpRunsCookie(req), appendLog(req, entriesForRun(out, task)), recordRun(req, out, task)]);
    } catch (e) {
      return send(res, 500, { error: e.message }, 'application/json', bumpRunsCookie(req));
    }
  }

  if (req.method === 'GET') return send(res, 200, appPage(), 'text/html');
  send(res, 404, { error: 'not found' });
}).listen(process.env.PORT || 3000, () => console.log('AI company on :' + (process.env.PORT || 3000) + (DEMO ? ' (DEMO mode, no keys)' : ' providers: ' + team().map(p => p.id).join(','))));
