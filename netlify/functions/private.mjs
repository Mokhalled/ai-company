// POST /api/private
import { isAuthed } from '../../lib/auth.js';
import { loadPrivate, savePrivate, privateCookie, privateToday, countPrivate, PRIVATE_CAP } from '../../lib/rooms.js';
import { privateChat } from '../../lib/company.js';

export const config = { path: '/api/private' };

const json = (code, obj, cookies = []) => {
  const h = new Headers({ 'content-type': 'application/json' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(JSON.stringify(obj), { status: code, headers: h });
};

export default async (request) => {
  if (!isAuthed(request)) return json(401, { error: 'unauthorized' });
  if (request.method !== 'POST') return json(405, { error: 'POST only' });
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  if (!text) return json(400, { error: 'اكتب رسالة أولا.' });
  if (privateToday(request) >= PRIVATE_CAP) return json(429, { error: 'انتهى عدد رسائل اليوم المجاني. جرّب غدا.' });
  const msgs = await loadPrivate(request);
  msgs.push({ r: 'u', t: text.slice(0, 400) });
  try {
    const reply = await privateChat(msgs);
    msgs.push({ r: 'a', t: reply });
    await savePrivate(msgs);
    return json(200, { reply, msgs }, [privateCookie(msgs), countPrivate(request)]);
  } catch (e) {
    return json(502, { error: e.message }, [privateCookie(msgs)]);
  }
};
