// GET/POST /api/login
import { checkPassword, authCookie } from '../../lib/auth.js';
import { loginPage } from '../../lib/page.js';

export default async (request) => {
  if (request.method === 'POST') {
    const form = await request.formData().catch(() => new URLSearchParams());
    if (checkPassword(String(form.get('password') || ''))) {
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': authCookie() } });
    }
    return new Response(loginPage('Wrong password.'), { status: 401, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  return new Response(loginPage(), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
