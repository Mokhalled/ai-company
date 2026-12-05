// POST /api/note
import { isAuthed } from '../../lib/auth.js';
import { loadManager, saveManager, managerCookie } from '../../lib/rooms.js';

export const config = { path: '/api/note' };

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  if (request.method !== 'POST') return Response.redirect(new URL('/rooms', request.url), 303);
  const f = await request.formData().catch(() => new URLSearchParams());
  const mgr = await loadManager(request);
  const text = String(f.get('text') || '').slice(0, 600);
  let back = '/rooms?view=manager';
  if (f.get('scope') === 'team') {
    const id = String(f.get('team') || '');
    if (id in mgr.teams) mgr.teams[id] = text.slice(0, 300);
    back = '/rooms?view=team&team=' + encodeURIComponent(id);
  } else {
    mgr.notes = text;
  }
  await saveManager(mgr);
  return new Response(null, { status: 303, headers: { location: back, 'set-cookie': managerCookie(mgr) } });
};
