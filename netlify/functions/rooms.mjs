// GET /rooms
import { isAuthed } from '../../lib/auth.js';
import { readRooms, readMeeting, readManager, readPrivate } from '../../lib/rooms.js';
import { roomsPage } from '../../lib/rooms-page.js';

export const config = { path: '/rooms' };

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  const u = new URL(request.url);
  const html = roomsPage({
    rooms: readRooms(request),
    meeting: readMeeting(request),
    manager: readManager(request),
    privateMsgs: readPrivate(request),
    view: u.searchParams.get('view') || 'meeting',
    teamId: u.searchParams.get('team') || '',
  });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
