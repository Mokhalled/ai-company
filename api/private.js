// POST /api/private  json {text} -> one private reply from the assistant
import { isAuthed } from '../lib/auth.js';
import { loadPrivate, savePrivate, privateCookie, privateToday, countPrivate, PRIVATE_CAP } from '../lib/rooms.js';
import { privateChat } from '../lib/company.js';

const json = (res, code, obj, cookies = []) => {
  res.writeHead(code, { 'content-type': 'application/json', ...(cookies.length ? { 'set-cookie': cookies } : {}) });
  res.end(JSON.stringify(obj));
};

export default async function handler(req, res) {
  if (!isAuthed(req)) return json(res, 401, { error: 'unauthorized' });
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  let body = '';
  for await (const c of req) { body += c; if (body.length > 20000) break; }
  let text = '';
  try { text = String(JSON.parse(body).text || '').trim(); } catch {}
  if (!text) return json(res, 400, { error: 'اكتب رسالة أولا.' });
  if (privateToday(req) >= PRIVATE_CAP) return json(res, 429, { error: 'انتهى عدد رسائل اليوم المجاني. جرّب غدا.' });
  const msgs = await loadPrivate(req);
  msgs.push({ r: 'u', t: text.slice(0, 400) });
  try {
    const reply = await privateChat(msgs);
    msgs.push({ r: 'a', t: reply });
    await savePrivate(msgs);
    return json(res, 200, { reply, msgs }, [privateCookie(msgs), countPrivate(req)]);
  } catch (e) {
    return json(res, 502, { error: e.message }, [privateCookie(msgs)]);
  }
}
