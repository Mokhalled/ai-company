// POST /api/note  form {scope: manager|team, team?, text} -> saves a note and returns to the room
import { isAuthed } from '../lib/auth.js';
import { loadManager, saveManager, managerCookie } from '../lib/rooms.js';

export default async function handler(req, res) {
  if (!isAuthed(req)) { res.writeHead(303, { location: '/api/login' }); return res.end(); }
  if (req.method !== 'POST') { res.writeHead(303, { location: '/rooms' }); return res.end(); }
  let body = '';
  for await (const c of req) { body += c; if (body.length > 8000) break; }
  const f = new URLSearchParams(body);
  const mgr = await loadManager(req);
  const text = String(f.get('text') || '').slice(0, 600);
  const scope = f.get('scope');
  let back = '/rooms?view=manager';
  if (scope === 'team') {
    const id = String(f.get('team') || '');
    if (id in mgr.teams) mgr.teams[id] = text.slice(0, 300);
    back = '/rooms?view=team&team=' + encodeURIComponent(id);
  } else {
    mgr.notes = text;
  }
  await saveManager(mgr);
  res.writeHead(303, { 'set-cookie': managerCookie(mgr), location: back });
  res.end();
}
