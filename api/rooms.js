// GET /rooms  -> meeting room, team rooms, manager room (behind the gate)
import { isAuthed } from '../lib/auth.js';
import { readRooms, readMeeting, readManager, readPrivate } from '../lib/rooms.js';
import { roomsPage } from '../lib/rooms-page.js';

export default async function handler(req, res) {
  if (!isAuthed(req)) { res.writeHead(303, { location: '/api/login' }); return res.end(); }
  const u = new URL(req.url, 'http://x');
  const view = u.searchParams.get('view') || 'meeting';
  const teamId = u.searchParams.get('team') || '';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(roomsPage({ rooms: readRooms(req), meeting: readMeeting(req), manager: readManager(req), privateMsgs: readPrivate(req), view, teamId }));
}
