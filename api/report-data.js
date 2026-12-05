// GET /api/report-data  -> the run log as JSON for the report page
import { isAuthed } from '../lib/auth.js';
import { readLog } from '../lib/log.js';

export default async function handler(req, res) {
  if (!isAuthed(req)) {
    res.writeHead(401, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'locked' }));
    return;
  }
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(readLog(req)));
}
