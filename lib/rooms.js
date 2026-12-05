// Team rooms, the meeting room and the manager's room.
// No database: everything lives in signed cookies, same approach as the run log.
import { sign, unsign, cookies } from './auth.js';
import { dbGet, dbPut } from './store.js';
import { envv } from './envs.js';

// كل فريق شخص له اسم وطبع ثابت، مش موديل.
export const TEAMS = [
  {
    id: 'research', name: 'سلمى', team: 'فريق البحث', icon: '🔎',
    role: 'بتدور على الأرقام والمعلومات بسرعة، وبتقول اللي لقيته بصراحة',
    voice: 'مصرية مباشرة، بتحب الدليل والرقم، بتقول "أنا شوفت" و"الرقم بيقول"',
  },
  {
    id: 'writing', name: 'ياسر', team: 'فريق الكتابة', icon: '✍️',
    role: 'بيكتب النص النهائي بلغة الناس، وبيكره التعقيد والكلام الكبير',
    voice: 'مصري ودود، بيبدأ بـ"بص يا محمد"، وبيحب الجمل القصيرة',
  },
  {
    id: 'review', name: 'أحمد', team: 'فريق المراجعة', icon: '✅',
    role: 'بتلاحظ الناقص والغلط قبل ما حد يشتكي، وبتقول رأيها من غير مجاملة',
    voice: 'مصرية هادية وحاسمة، بتقول "قبل ما نبعت، خلينا نتأكد"',
  },
];

// الاسم القديم للزميل في المراجعة اتغيّر لأحمد: نصلّح أي نص قديم محفوظ وقت القراءة.
export const RENAMED = { 'نهى': 'أحمد' };
export const fixName = (s) => String(s == null ? '' : s).replace(/(?<![أيتمنس])نهى(?![\u0621-\u064A])/g, 'أحمد');

const MAX_JSON = 3200; // stay well under the 4KB cookie limit before base64

const unpack = (raw) => {
  const i = String(raw || '').lastIndexOf('.');
  if (i < 0) return null;
  const body = raw.slice(0, i), sig = raw.slice(i + 1);
  if (unsign(body) !== sig) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); } catch { return null; }
};

const pack = (name, obj, days = 30) => {
  const json = JSON.stringify(obj);
  const body = Buffer.from(json, 'utf8').toString('base64url');
  return `${name}=${body}.${sign(body)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${days * 86400}`;
};

const get = (req, name) => unpack(cookies(req)[name]);

const shapeRooms = (r = {}) => {
  const teams = {};
  for (const t of TEAMS) {
    const s = (r && r.teams && r.teams[t.id]) || {};
    teams[t.id] = {
      task: String(s.task || ''),
      state: s.state === 'working' ? 'working' : '',
      done: Array.isArray(s.done) ? s.done.slice(0, 4) : [],
    };
  }
  return { teams, lastTask: String((r && r.lastTask) || '') };
};

export const readRooms = (req) => shapeRooms(get(req, 'r_rooms') || {});
export async function loadRooms(req) {
  const d = await dbGet('rooms');
  return d && d.teams ? shapeRooms(d) : readRooms(req);
}
export const saveRooms = (rooms) => dbPut('rooms', rooms);

export const roomsCookie = (rooms) => pack('r_rooms', rooms);

const shapeMeeting = (m) => {
  if (!m || !Array.isArray(m.msgs)) return null;
  return {
    topic: fixName(m.topic).slice(0, 160),
    at: String(m.at || ''),
    msgs: m.msgs.slice(0, 12).map(x => ({ w: fixName(x.w), t: fixName(x.t) })),
    decision: fixName(m.decision),
  };
};

export const readMeeting = (req) => shapeMeeting(get(req, 'r_mtg'));
export async function loadMeeting(req) {
  const d = shapeMeeting(await dbGet('meeting'));
  return d || readMeeting(req);
}
export const saveMeeting = (m) => dbPut('meeting', m);

export const meetingCookie = (m) => pack('r_mtg', m);

const shapeManager = (m = {}) => {
  const teams = {};
  for (const t of TEAMS) teams[t.id] = String((m && m.teams && m.teams[t.id]) || '');
  return { notes: String((m && m.notes) || ''), teams };
};

export const readManager = (req) => shapeManager(get(req, 'r_mgr') || {});
export async function loadManager(req) {
  const d = await dbGet('manager');
  return d ? shapeManager(d) : readManager(req);
}
export const saveManager = (mgr) => dbPut('manager', mgr);

export const managerCookie = (mgr) => pack('r_mgr', mgr);

// Trim what we keep, so a long meeting still fits in a cookie.
export const trimMeeting = (m) => ({
  topic: String(m.topic || '').slice(0, 160),
  at: m.at,
  msgs: (m.msgs || []).slice(-8).map(x => ({ w: fixName(String(x.w || '')).slice(0, 24), t: fixName(String(x.t || '')).replace(/\s+/g, ' ').slice(0, 160) })),
  decision: String(m.decision || '').replace(/\s+/g, ' ').slice(0, 280),
});

// A normal run updates the rooms: which team has what, and what it finished.
export function applyRun(roomsIn, out, task) {
  const rooms = shapeRooms(roomsIn);
  rooms.lastTask = String(task || '').slice(0, 140);
  const parts = out.parts || [];
  const at = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });
  TEAMS.forEach((t, i) => {
    const p = parts.find(x => x.team === t.id) || parts[i];
    if (!p) return;
    const done = rooms.teams[t.id].done;
    done.unshift({ title: String(p.title || '').slice(0, 80), at });
    rooms.teams[t.id] = { task: '', state: '', done: done.slice(0, 4) };
  });
  return rooms;
}

export const recordRun = (req, out, task) => roomsCookie(applyRun(readRooms(req), out, task));

// Meetings cost model calls, so they get their own small daily budget per visitor.
export const MEETING_CAP = Number(envv('DAILY_MEETING_CAP', 8) || 8);
const dayKey = () => new Date().toISOString().slice(0, 10);
export function meetingsToday(req) {
  const c = get(req, 'r_cnt');
  return c && c.d === dayKey() ? Number(c.n) || 0 : 0;
}
export const countCookie = (req) => pack('r_cnt', { d: dayKey(), n: meetingsToday(req) + 1 }, 1);

// الغرفة الخاصة: a one-to-one thread between the user and the assistant.
// Its own cookie, never merged into a meeting or a team room.
export const PRIVATE_CAP = Number(envv('DAILY_PRIVATE_CAP', 15) || 15);
const shapePrivate = (msgs) => (Array.isArray(msgs)
  ? msgs.slice(-8).map(m => ({ r: m.r === 'u' ? 'u' : 'a', t: String(m.t || '').slice(0, 400) }))
  : []);

export const readPrivate = (req) => {
  const p = get(req, 'r_pvt');
  return p && Array.isArray(p.msgs) ? shapePrivate(p.msgs) : [];
};
export async function loadPrivate(req) {
  const d = await dbGet('private');
  const msgs = d && Array.isArray(d.msgs) ? shapePrivate(d.msgs) : [];
  return msgs.length ? msgs : readPrivate(req);
}
export const savePrivate = (msgs) => dbPut('private', { msgs: shapePrivate(msgs) });
export const privateCookie = (msgs) => pack('r_pvt', {
  msgs: msgs.slice(-8).map(m => ({ r: m.r === 'u' ? 'u' : 'a', t: String(m.t || '').replace(/\s+/g, ' ').slice(0, 300) })),
});
export function privateToday(req) {
  const c = get(req, 'r_pc');
  return c && c.d === dayKey() ? Number(c.n) || 0 : 0;
}
export const countPrivate = (req) => pack('r_pc', { d: dayKey(), n: privateToday(req) + 1 }, 1);
