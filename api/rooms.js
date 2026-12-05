// GET /rooms  -> meeting room, team rooms, manager room (behind the gate)
import { isAuthed } from '../lib/auth.js';
import { loadRooms, loadMeeting, loadManager, loadPrivate } from '../lib/rooms.js';
import { roomsPage } from '../lib/rooms-page.js';

export default async function handler(req, res) {
  if (!isAuthed(req)) { res.writeHead(303, { location: '/api/login' }); return res.end(); }
  const u = new URL(req.url, 'http://x');
  const view = u.searchParams.get('view') || 'meeting';
  const teamId = u.searchParams.get('team') || '';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(roomsPage({ rooms: await loadRooms(req), meeting: await loadMeeting(req), manager: await loadManager(req), privateMsgs: await loadPrivate(req), view, teamId }));
}
