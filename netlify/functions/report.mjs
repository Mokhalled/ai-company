// GET /report
import { isAuthed } from '../../lib/auth.js';
import { reportPage } from '../../lib/report-page.js';

export default async (request) => {
  if (!isAuthed(request)) return Response.redirect(new URL('/api/login', request.url), 303);
  return new Response(reportPage(), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
