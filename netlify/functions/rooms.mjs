// GET /rooms
import { isAuthed } from '../../lib/auth.js';
import { loadRooms, loadMeeting, loadManager, loadPrivate } from '../../lib/rooms.js';
import { roomsPage } from '../../lib/rooms-page.js';
import { loadMemory } from '../../lib/memory.js';

export const config = { path: '/rooms' };

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  const u = new URL(request.url);
  const html = roomsPage({
    rooms: await loadRooms(request),
    meeting: await loadMeeting(request),
    manager: await loadManager(request),
    privateMsgs: await loadPrivate(request),
    memory: await loadMemory(),
    view: u.searchParams.get('view') || 'meeting',
    teamId: u.searchParams.get('team') || '',
  });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
