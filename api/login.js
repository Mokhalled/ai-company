// POST /api/login  -> checks the shared password and sets the cookie
// GET  /api/login  -> the sign-in page
import { checkPassword, authCookie } from '../lib/auth.js';
import { loginPage } from '../lib/page.js';

const html = (res, code, body) => { res.writeHead(code, { 'content-type': 'text/html; charset=utf-8' }); res.end(body); };

export default async function handler(req, res) {
  if (req.method === 'POST') {
    let body = '';
    for await (const chunk of req) { body += chunk; if (body.length > 2000) break; }
    const pw = new URLSearchParams(body).get('password') || '';
    if (checkPassword(pw)) {
      res.writeHead(303, { 'set-cookie': authCookie(), location: '/' });
      res.end();
      return;
    }
    return html(res, 401, loginPage('Wrong password.'));
  }
  html(res, 200, loginPage());
}
