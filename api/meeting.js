// POST /api/meeting {topic} -> a real round: each team speaks, replies, coordinator decides
import { isAuthed } from '../lib/auth.js';
import { discuss } from '../lib/company.js';
import { loadManager, saveMeeting, meetingCookie, trimMeeting, meetingsToday, countCookie, MEETING_CAP } from '../lib/rooms.js';

export const config = { maxDuration: 120 };

const json = (res, code, obj, cookies = []) => {
  const headers = { 'content-type': 'application/json; charset=utf-8' };
  if (cookies.length) headers['set-cookie'] = cookies;
  res.writeHead(code, headers);
  res.end(JSON.stringify(obj));
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!isAuthed(req)) return json(res, 401, { error: 'locked' });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 8000) break; }
  let topic = '';
  try { topic = String(JSON.parse(body).topic || '').trim(); } catch {}
  if (!topic) return json(res, 400, { error: 'topic required' });
  if (meetingsToday(req) >= MEETING_CAP) return json(res, 429, { error: `Daily meeting limit reached (${MEETING_CAP} a day). Try again tomorrow.` });
  try {
    const mgr = await loadManager(req);
    const out = await discuss(topic.slice(0, 300), { manager: mgr.notes, teamNotes: mgr.teams });
    const saved = trimMeeting(out);
    await saveMeeting(saved);
    return json(res, 200, out, [meetingCookie(saved), countCookie(req)]);
  } catch (e) {
    return json(res, 500, { error: e.message }, [countCookie(req)]);
  }
}
