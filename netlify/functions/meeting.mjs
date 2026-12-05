// POST /api/meeting
import { isAuthed } from '../../lib/auth.js';
import { discuss } from '../../lib/company.js';
import { readManager, meetingCookie, trimMeeting, meetingsToday, countCookie, MEETING_CAP } from '../../lib/rooms.js';

export const config = { path: '/api/meeting' };

const json = (status, obj, cookies = []) => {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(JSON.stringify(obj), { status, headers: h });
};

export default async (request) => {
  if (request.method !== 'POST') return json(405, { error: 'POST only' });
  if (!isAuthed(request)) return json(401, { error: 'locked' });
  let topic = '';
  try { topic = String((await request.json()).topic || '').trim(); } catch {}
  if (!topic) return json(400, { error: 'topic required' });
  if (meetingsToday(request) >= MEETING_CAP) return json(429, { error: `Daily meeting limit reached (${MEETING_CAP} a day). Try again tomorrow.` });
  try {
    const mgr = readManager(request);
    const out = await discuss(topic.slice(0, 300), { manager: mgr.notes, teamNotes: mgr.teams });
    return json(200, out, [meetingCookie(trimMeeting(out)), countCookie(request)]);
  } catch (e) {
    return json(500, { error: e.message }, [countCookie(request)]);
  }
};
