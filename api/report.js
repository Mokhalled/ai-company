// GET /report  -> the daily report page, behind the gate
import { isAuthed } from '../lib/auth.js';
import { reportPage } from '../lib/report-page.js';

export default async function handler(req, res) {
  if (!isAuthed(req)) {
    res.writeHead(303, { location: '/api/login' });
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(reportPage());
}
