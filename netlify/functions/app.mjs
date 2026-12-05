// GET /  -> the app page, only with a valid gate cookie
import { isAuthed } from '../../lib/auth.js';
import { appPage } from '../../lib/page.js';

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  return new Response(appPage(), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
