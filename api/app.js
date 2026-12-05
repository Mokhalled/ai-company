// GET /  -> the app page, only with a valid cookie
import { isAuthed } from '../lib/auth.js';
import { appPage } from '../lib/page.js';

export default async function handler(req, res) {
  if (!isAuthed(req)) {
    res.writeHead(303, { location: '/api/login' });
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(appPage());
}
