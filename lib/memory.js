// ذاكرة صغيرة بين المهام: سطر واحد لكل فريق عن آخر شغل، وتوجيهات المدير الدائمة.
// Everything lives in one small row in app_state, and every prompt gets only a few
// short lines, so prompts never grow without limit.
import { dbGet, dbPut } from './store.js';
import { TEAMS, fixName } from './rooms.js';

const MAX_LINES = 3; // per team
const MAX_PREFS = 4;
const LINE = 140;

export const emptyMemory = () => ({ teams: Object.fromEntries(TEAMS.map(t => [t.id, []])), prefs: [] });

export const shapeMemory = (m = {}) => {
  const teams = {};
  for (const t of TEAMS) {
    const arr = (m && m.teams && m.teams[t.id]) || [];
    teams[t.id] = Array.isArray(arr) ? arr.slice(0, MAX_LINES).map(x => fixName(String(x)).slice(0, LINE)) : [];
  }
  const prefs = Array.isArray(m && m.prefs) ? m.prefs.slice(0, MAX_PREFS).map(x => fixName(String(x)).slice(0, LINE)) : [];
  return { teams, prefs };
};

export async function loadMemory() { return shapeMemory(await dbGet('memory')); }
export const saveMemory = (m) => dbPut('memory', shapeMemory(m));
export const clearMemory = () => dbPut('memory', emptyMemory());

const one = (s) => fixName(String(s || '')).replace(/\s+/g, ' ').trim().slice(0, LINE);
const push = (arr, line, max) => (line ? [line, ...arr.filter(x => x !== line)].slice(0, max) : arr);

// بعد كل مهمة: سطر لكل فريق + آخر توجيه من المدير + آخر حاجة قالها في الغرفة الخاصة.
export function rememberRun(mem, out, task, { managerNotes = '', privateMsgs = [] } = {}) {
  const m = shapeMemory(mem);
  const parts = out.parts || [];
  TEAMS.forEach((t, i) => {
    const p = parts.find(x => x.team === t.id) || parts[i];
    if (!p) return;
    m.teams[t.id] = push(m.teams[t.id], one(`"${String(task).slice(0, 50)}" → ${p.title || 'شغل'}`), MAX_LINES);
  });
  m.prefs = push(m.prefs, one(managerNotes), MAX_PREFS);
  const lastUser = [...(privateMsgs || [])].reverse().find(x => x.r === 'u');
  if (lastUser) m.prefs = push(m.prefs, one(lastUser.t), MAX_PREFS);
  return m;
}

// السطور التي تدخل في prompt الفريق قبل الشغل.
export function memoryFor(mem, teamId) {
  const m = shapeMemory(mem);
  const own = (m.teams[teamId] || []).slice(0, MAX_LINES);
  const prefs = m.prefs.slice(0, MAX_PREFS);
  const bits = [];
  if (own.length) bits.push(`شغل قديم لك: ${own.join(' | ')}`);
  if (prefs.length) bits.push(`توجيهات المدير الدائمة: ${prefs.join(' | ')}`);
  return bits.join('\n');
}
