// Cloudflare Workers entry: one fetch router over the same lib/ the Netlify build
// uses, plus the queue consumer that runs one step of a task per invocation.
let appPromise = null;

async function app(env) {
  if (!appPromise) {
    globalThis.__ENV = env || {};
    appPromise = (async () => ({
      auth: await import('../lib/auth.js'),
      page: await import('../lib/page.js'),
      rooms: await import('../lib/rooms.js'),
      roomsPage: await import('../lib/rooms-page.js'),
      reportPage: await import('../lib/report-page.js'),
      memory: await import('../lib/memory.js'),
      company: await import('../lib/company.js'),
      steps: await import('../lib/runsteps.js'),
      log: await import('../lib/log.js'),
      job: await import('../lib/job.js'),
      store: await import('../lib/store.js'),
      meet: await import('../lib/meet.js'),
      meetingPage: await import('../lib/meeting-page.js'),
      peoplePage: await import('../lib/people-page.js'),
      identity: await import('../lib/identity.js'),
      art: await import('../lib/art.js'),
      jobPage: await import('../lib/job-page.js'),
      instinct: await import('../lib/instinct.js'),
      uploadPage: await import('../lib/upload-page.js'),
      mohAuth: await import('../lib/moh-auth.js'),
    }))();
  }
  globalThis.__ENV = env || {};
  return appPromise;
}


const enc = new TextEncoder();
async function hmacHex(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function cookieOf(request, name) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}
function b64Of(buf) {
  const u8 = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
const MB4 = 4 * 1024 * 1024;

const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...extra } });
const json = (obj, status = 200, cookies = []) => {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(JSON.stringify(obj), { status, headers: h });
};
const back = (url, to, cookies = []) => {
  const h = new Headers({ location: to });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(null, { status: 303, headers: h });
};

export default {
  async fetch(request, env, ctx) {
    const A = await app(env);
    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    const { auth } = A;

    try {
      if (p === '/') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const [rooms, manager, memory] = [await A.rooms.loadRooms(request), await A.rooms.loadManager(request), await A.memory.loadMemory()];
        return html(A.page.appPage({ rooms, manager, memory }));
      }

      // ---- صفحات الرفع الشخصية: لكل عضو بوابته ومهامه هو بس، ومن غير أي حاجة تانية.
      if (['/m', '/z'].some(b => p === b || p.startsWith(b + '/'))) {
        const base = p.slice(0, 2);
        const who = base === '/m' ? 'mohamed' : 'zylaro';
        const nm = who === 'mohamed' ? 'محمد' : 'Zylaro';
        const ck = base === '/m' ? 'mk_m' : 'mk_z';
        const seed = base === '/m' ? String(env.MOHAMED_PASSWORD || '') : String(env.ZYLARO_PASSWORD || '');
        const row = await A.mohAuth.authRow(who);
        const token = row ? await A.mohAuth.cookieFor(row, who) : (seed ? await hmacHex(seed, who + '-upload-v1') : '');
        const authed = () => !!token && cookieOf(request, ck) === token;
        const cookie = ck + '=' + encodeURIComponent(token) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000';

        // اختيار كلمة السر بنفسه: رابط مرة واحدة (محمد فقط دلوقتي).
        if (p === '/m/setup') {
          if (request.method !== 'POST') {
            const t = url.searchParams.get('t') || '';
            const st = await A.mohAuth.readSetup(t);
            return html(A.uploadPage.setupPage({ token: t, msg: st.ok ? '' : st.why }), st.ok ? 200 : 410);
          }
          const f = await request.formData().catch(() => null);
          if (!f) return html(A.uploadPage.setupPage({ msg: 'مش قادر أقرأ اللي اتبعت.' }), 400);
          const t = String(f.get('t') || '');
          const p1 = String(f.get('password') || '');
          const p2 = String(f.get('password2') || '');
          const st = await A.mohAuth.readSetup(t);
          if (!st.ok) return html(A.uploadPage.setupPage({ token: t, msg: st.why }), 410);
          if (p1.length < 8) return html(A.uploadPage.setupPage({ token: t, msg: 'كلمة السر لازم ٨ حروف على الأقل.' }), 400);
          if (p1 !== p2) return html(A.uploadPage.setupPage({ token: t, msg: 'الكلمتين مش زي بعض.' }), 400);
          const made = await A.mohAuth.setPassword(p1, who);
          await A.mohAuth.burnSetup(st.row);
          return back(url, '/m', ['mk_m=' + encodeURIComponent(await A.mohAuth.cookieFor(made, who)) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000']);
        }

        if (p === base + '/logout') return back(url, base, [ck + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0']);

        if (p === base + '/login') {
          if (request.method !== 'POST') return back(url, base);
          const f = await request.formData().catch(() => new URLSearchParams());
          const pw = String(f.get('password') || '');
          const good = row ? await A.mohAuth.checkPassword(pw, row) : (!!seed && pw === seed);
          if (good) return back(url, base, [cookie]);
          return html(A.uploadPage.loginPage('كلمة المرور غلط.', nm, base), 401);
        }

        if (p === base + '/submit') {
          if (request.method !== 'POST') return back(url, base);
          if (!authed()) return back(url, base);
          const f = await request.formData().catch(() => null);
          if (!f) return back(url, base + '?e=' + encodeURIComponent('مش قادر أقرأ اللي اتبعت.'));
          const job = String(f.get('job') || '');
          const text = String(f.get('text') || '').slice(0, 20000);
          const fileObj = f.get('file');
          const imgObj = f.get('image');
          const has = (o) => o && typeof o === 'object' && Number(o.size) > 0;
          if (has(fileObj) && Number(fileObj.size) > MB4) return back(url, base + '?e=' + encodeURIComponent('الملف أكبر من ٤ ميجا.'));
          if (has(imgObj) && Number(imgObj.size) > MB4) return back(url, base + '?e=' + encodeURIComponent('الصورة أكبر من ٤ ميجا.'));
          if (!text.trim() && !has(fileObj) && !has(imgObj)) return back(url, base + '?e=' + encodeURIComponent('اكتب نتيجة أو ارفع ملف.'));
          const payload = { text };
          if (has(fileObj)) payload.file = { name: String(fileObj.name || 'ملف'), mime: String(fileObj.type || 'application/octet-stream'), b64: b64Of(await fileObj.arrayBuffer()) };
          if (has(imgObj)) payload.image = { mime: String(imgObj.type || 'image/png'), b64: b64Of(await imgObj.arrayBuffer()) };
          try {
            await A.instinct.finish(job, payload);
            return back(url, base + '?done=1');
          } catch (e) {
            return back(url, base + '?e=' + encodeURIComponent(e.message || 'تعذر الرفع.'));
          }
        }

        if (!authed()) return html(A.uploadPage.loginPage('', nm, base));
        const waiting = (await A.instinct.waiting()).filter(t => t.member === who);
        return html(A.uploadPage.uploadPage({
          tasks: waiting,
          done: url.searchParams.get('done') ? '1' : '',
          error: url.searchParams.get('e') || '',
          who: nm,
          base,
        }));
      }

      if (p === '/api/login') {
        if (request.method === 'POST') {
          const form = await request.formData().catch(() => new URLSearchParams());
          if (auth.checkPassword(String(form.get('password') || ''))) return back(url, '/', [auth.authCookie()]);
          return html(A.page.loginPage('Wrong password.'), 401);
        }
        return html(A.page.loginPage());
      }

      if (p === '/rooms') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const body = A.roomsPage.roomsPage({
          rooms: await A.rooms.loadRooms(request),
          meeting: await A.rooms.loadMeeting(request),
          manager: await A.rooms.loadManager(request),
          privateMsgs: await A.rooms.loadPrivate(request),
          memory: await A.memory.loadMemory(),
          view: url.searchParams.get('view') || 'meeting',
          teamId: url.searchParams.get('team') || '',
        });
        return html(body);
      }

      if (p === '/report') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        return html(A.reportPage.reportPage());
      }

      if (p === '/api/report-data') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        return json(A.log.readLog(request));
      }

      if (p === '/api/memory-clear') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        await A.memory.clearMemory();
        return back(url, '/rooms?view=manager');
      }

      if (p === '/api/note') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        if (request.method !== 'POST') return back(url, '/rooms');
        const f = await request.formData().catch(() => new URLSearchParams());
        const mgr = await A.rooms.loadManager(request);
        const text = String(f.get('text') || '').slice(0, 600);
        let to = '/rooms?view=manager';
        if (f.get('scope') === 'team') {
          const id = String(f.get('team') || '');
          if (id in mgr.teams) mgr.teams[id] = text.slice(0, 300);
          to = '/rooms?view=team&team=' + encodeURIComponent(id);
        } else {
          mgr.notes = text;
        }
        await A.rooms.saveManager(mgr);
        return back(url, to, [A.rooms.managerCookie(mgr)]);
      }

      if (p === '/api/meeting') {
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        let topic = '';
        try { topic = String((await request.json()).topic || '').trim(); } catch {}
        if (!topic) return json({ error: 'topic required' }, 400);
        if (A.rooms.meetingsToday(request) >= A.rooms.MEETING_CAP) return json({ error: `Daily meeting limit reached (${A.rooms.MEETING_CAP} a day). Try again tomorrow.` }, 429);
        try {
          const mgr = await A.rooms.loadManager(request);
          const out = await A.company.discuss(topic.slice(0, 300), { manager: mgr.notes, teamNotes: mgr.teams });
          const saved = A.rooms.trimMeeting(out);
          await A.rooms.saveMeeting(saved);
          return json(out, 200, [A.rooms.meetingCookie(saved), A.rooms.countCookie(request)]);
        } catch (e) {
          return json({ error: e.message }, 500, [A.rooms.countCookie(request)]);
        }
      }

      if (p === '/api/private') {
        if (!auth.isAuthed(request)) return json({ error: 'unauthorized' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        const text = String(body.text || '').trim();
        if (!text) return json({ error: 'اكتب رسالة أولا.' }, 400);
        if (A.rooms.privateToday(request) >= A.rooms.PRIVATE_CAP) return json({ error: 'انتهى عدد رسائل اليوم المجاني. جرّب غدا.' }, 429);
        const msgs = await A.rooms.loadPrivate(request);
        msgs.push({ r: 'u', t: text.slice(0, 400) });
        try {
          const reply = await A.company.privateChat(msgs);
          msgs.push({ r: 'a', t: reply });
          await A.rooms.savePrivate(msgs);
          return json({ reply, msgs }, 200, [A.rooms.privateCookie(msgs), A.rooms.countPrivate(request)]);
        } catch (e) {
          return json({ error: e.message }, 502, [A.rooms.privateCookie(msgs)]);
        }
      }

      if (p === '/api/run') {
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        let task = '';
        try { task = String((await request.json()).task || '').trim(); } catch {}
        if (!task) return json({ error: 'task required' }, 400);
        const used = await auth.runsUsed(request);
        if (used >= auth.CAP) return json({ error: `Daily limit reached (${auth.CAP} runs a day). Try again tomorrow.` }, 429);
        const jobId = A.job.newJobId();
        await auth.recordRun(request, jobId);
        try {
          await A.steps.startRun(env, jobId, task.slice(0, 2000));
        } catch (e) {
          return json({ error: 'تعذر بدء المهمة. جرّب مرة أخرى.' }, 500, [auth.bumpRunsCookie(request)]);
        }
        return json({ jobId, started: true }, 200, [auth.bumpRunsCookie(request)]);
      }

      if (p === '/api/progress') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        return json(await A.steps.runProgress(url.searchParams.get('job') || ''));
      }


      if (p === '/meeting') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const meet = await A.meet.load();
        const last = await A.store.dbGet('job:last');
        const job = last && last.status === 'running' ? String(last.job || '') : '';
        return html(A.meetingPage.meetingPage({ meeting: meet, job }));
      }

      if (p === '/api/say') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        try {
          const m = await A.meet.say(String(body.text || ''), { jobId: String(body.job || '') });
          return json({ ok: true, msgs: m.msgs.slice(-4) });
        } catch (e) {
          return json({ error: e.message || 'مشكلة مؤقتة.' }, 400);
        }
      }

      if (p === '/agent' || p === '/team') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const id = url.searchParams.get('id') || 'research';
        const last = await A.store.dbGet('job:last');
        const mine = await A.store.dbGet('lastjob:' + id);
        const job = (mine && mine.job) ? String(mine.job) : (last ? String(last.job || '') : '');
        const rows = job ? await A.store.dbList('step:' + job + ':') : [];
        const steps = rows.map(r => ({ key: r.id.slice(('step:' + job + ':').length), team: (r.data && r.data.team) || r.id.slice(('step:' + job + ':').length).split(':')[1], data: r.data }));
        const rooms = await A.rooms.loadRooms(request);
        const meeting = await A.rooms.loadMeeting(request);
        const page = p === '/agent'
          ? A.peoplePage.agentPage({ id, steps, rooms, lastJob: job })
          : A.peoplePage.teamPage({ id, steps, rooms, lastJob: job, meeting });
        return html(page);
      }

      // إنستنكت: العضو الخامس. الشغل بتاعه مش بيتشغل على الموديلات المجانية.
      if (p === '/api/instinct') {
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const body = await request.json().catch(() => ({}));
        try {
          const job = await A.instinct.assign(env, body.task, body.member);
          return json({ job, started: true });
        } catch (e) {
          return json({ error: e.message || 'تعذر تسجيل المهمة.' }, 400);
        }
      }

      // الشغّال الخارجي بيسحب المهام اللي مستنية بمفتاحه الخاص (مش كلمة سر الموقع).
      if (p === '/api/instinct/queue') {
        if (!A.instinct.keyOk(request, env)) return json({ error: 'unauthorized' }, 401);
        return json({ tasks: await A.instinct.waiting() });
      }

      if (p === '/api/instinct/result') {
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        if (!A.instinct.keyOk(request, env)) return json({ error: 'unauthorized' }, 401);
        const body = await request.json().catch(() => ({}));
        try {
          const out = await A.instinct.finish(body.job, { text: body.text, file: body.file, image: body.image });
          return json({ ok: true, job: out.job, member: out.member });
        } catch (e) {
          return json({ error: e.message || 'تعذر تسجيل النتيجة.' }, 400);
        }
      }

      if (p === '/api/dfile') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const id = url.searchParams.get('job') || '';
        const f = await A.instinct.fileFor(id);
        if (!f || !f.b64) return new Response('مفيش ملف للمهمة دي.', { status: 404 });
        const bin = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0));
        return new Response(bin, {
          headers: {
            'content-type': f.mime || 'application/octet-stream',
            'content-disposition': 'attachment; filename="' + String(f.name || 'file').replace(/[^\w.\-\u0600-\u06FF]/g, '_') + '"',
          },
        });
      }

      if (p === '/api/jobs') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        return json({ jobs: await A.steps.listRuns() });
      }

      if (p === '/job') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const id = url.searchParams.get('id') || '';
        const run = id ? await A.store.dbGet('run:' + id) : null;
        if (!run) return new Response('مفيش مهمة بالرقم ده.', { status: 404 });
        const img = await A.art.loadImage(id);
        const file = await A.instinct.fileFor(id);
        return html(A.jobPage.jobPage({ job: id, run, img: img ? { at: img.at } : null, file: file ? { name: file.name } : null }));
      }

      if (p === '/api/photo') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const who = url.searchParams.get('id') || '';
        const ph = await A.store.dbGet('photo:' + who);
        if (!ph || !ph.b64) return new Response('', { status: 404 });
        const bin = Uint8Array.from(atob(ph.b64), c => c.charCodeAt(0));
        return new Response(bin, { headers: { 'content-type': ph.mime || 'image/jpeg', 'cache-control': 'private, max-age=86400' } });
      }

      if (p === '/api/img') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const id = url.searchParams.get('job') || '';
        const img = id ? await A.art.loadImage(id) : null;
        if (!img || !img.b64) return new Response('مفيش صورة للمهمة دي.', { status: 404 });
        const bin = Uint8Array.from(atob(img.b64), c => c.charCodeAt(0));
        const dl = url.searchParams.get('download');
        return new Response(bin, {
          headers: {
            'content-type': img.mime || 'image/png',
            'cache-control': 'private, max-age=3600',
            ...(dl ? { 'content-disposition': 'attachment; filename="ai-company-' + id.replace(/[^a-z0-9]/gi, '') + (String(img.mime || '').includes('jpeg') ? '.jpg' : '.png') + '"' } : {}),
          },
        });
      }

      if (p === '/api/file') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const job = url.searchParams.get('job') || '';
        const run = job ? await A.store.dbGet('run:' + job) : null;
        const body = (run && run.result) || '';
        if (!body) return new Response('مفيش ملف للمهمة دي.', { status: 404 });
        return new Response('\ufeff' + body, {
          headers: {
            'content-type': 'text/plain; charset=utf-8',
            'content-disposition': 'attachment; filename="ai-company-' + job.replace(/[^a-z0-9]/gi, '') + '.txt"',
          },
        });
      }

      // The queue is the normal path; this is the same call when no queue is bound.
      if (p === '/internal/step' && request.method === 'POST') {
        if (!env.STEP_KEY || request.headers.get('x-step-key') !== env.STEP_KEY) return json({ error: 'no' }, 403);
        const msg = await request.json().catch(() => null);
        if (!msg) return json({ error: 'bad' }, 400);
        ctx.waitUntil(A.steps.handleStep(env, msg));
        return json({ ok: true }, 202);
      }

      if (p === '/favicon.ico') return new Response(null, { status: 204 });
      return new Response('Not found', { status: 404 });
    } catch (e) {
      console.log('route error', p, e && e.message);
      if (p.startsWith('/api/')) return json({ error: 'حصل خطأ. جرّب تاني.' }, 500);
      return new Response('خطأ مؤقت. جرّب تحديث الصفحة.', { status: 500 });
    }
  },

  async queue(batch, env) {
    const A = await app(env);
    for (const msg of batch.messages) {
      try {
        await A.steps.handleStep(env, msg.body);
        msg.ack();
      } catch (e) {
        console.log('step failed', JSON.stringify(msg.body || {}), e && e.message);
        msg.retry(); // capped by max_retries in wrangler.toml; the run fails cleanly after that
      }
    }
  },
};
