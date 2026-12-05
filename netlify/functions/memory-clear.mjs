// POST /api/memory-clear -> يمسح الذاكرة الصغيرة بين المهام
import { isAuthed } from '../../lib/auth.js';
import { clearMemory } from '../../lib/memory.js';

export const config = { path: '/api/memory-clear' };

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  await clearMemory();
  return new Response(null, { status: 303, headers: { location: '/rooms?view=manager' } });
};
