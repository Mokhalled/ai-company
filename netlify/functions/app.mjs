// GET /  -> the app page, only with a valid gate cookie
import { isAuthed } from '../../lib/auth.js';
import { appPage } from '../../lib/page.js';
import { loadRooms, loadManager } from '../../lib/rooms.js';
import { loadMemory } from '../../lib/memory.js';

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  const [rooms, manager, memory] = [await loadRooms(request), await loadManager(request), await loadMemory()];
  return new Response(appPage({ rooms, manager, memory }), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
