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
      route: await import('../lib/route.js'),
      search: await import('../lib/search.js'),
      outside: await import('../lib/outside.js'),
      pulse: await import('../lib/pulse.js'),
      avail: await import('../lib/avail.js'),
      quota: await import('../lib/quota.js'),
      round: await import('../lib/round.js'),
      supervisor: await import('../lib/supervisor.js'),
      project: await import('../lib/project.js'),
      cg: await import('../lib/outside-chatgpt.js'),
      opinions: await import('../lib/opinions.js'),
      opinionsPage: await import('../lib/opinions-page.js'),
      work: await import('../lib/work.js'),
      build: await import('../lib/build.js'),
      importsite: await import('../lib/importsite.js'),
      groups: await import('../lib/groups.js'),
      planPage: await import('../lib/plan-page.js'),
      groupPage: await import('../lib/group-page.js'),
      chatgptPage: await import('../lib/chatgpt-task-page.js'),
      projectDetail: await import('../lib/project-detail-page.js'),
      chatgptTask2: await import('../lib/chatgpt-task-page-v2.js'),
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

// الصفحات متتخزنش في المتصفح: كل طلب يجيب النسخة اللي على السيرفر دلوقتي.
const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, must-revalidate', ...extra } });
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
    try { const on = await A.store.dbGet('ownername'); if (on && on.name) A.identity.setOwnerName(on.name); } catch (e) {}
    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    const { auth } = A;

    try {
      // المواقع اللي الفريق بناه ونشره بنفسه: /s/<المشروع>/<الملف>
      if (p === '/s' || p.startsWith('/s/')) {
        const rest = p.slice(2).replace(/^\/+/, '').split('/');
        const pid = rest.shift() || '';
        const name = rest.join('/') || 'index.html';
        if (!pid) return new Response('مفيش موقع بالعنوان ده.', { status: 404 });
        const f = await A.build.serve(pid, name);
        if (!f) return new Response('الصفحة دي مش منشورة.', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
        if (f.bin) {
          const u8 = A.build.bytes(f);
          if (!u8) return new Response('الملف ده مش سليم.', { status: 500 });
          return new Response(u8, { headers: { 'content-type': f.type || 'image/png', 'cache-control': 'public, max-age=3600' } });
        }
        return new Response(f.body, { headers: { 'content-type': f.type || 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }

      // خطة تطوير المنتج
      if (p === '/plan') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        return html(A.planPage.planPage());
      }

      // جروب نقاش: كلام بس، جنب المشاريع
      if (p === '/g') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const gid = url.searchParams.get('id') || '';
        const grp = await A.groups.get(gid);
        if (!grp) return html(A.page.loginPage(), 404);
        return html(A.groupPage.groupPage({ g: grp }));
      }

      // آخر شغل عضو: الكود اللي بيكتبه دلوقتي، وآخر كود خلّصه، وآخر صورة عملها
      if (p === '/api/member/last') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const mid = url.searchParams.get('id') || '';
        const pr = A.identity.person(mid);
        const wip = await A.store.dbGet('wip:' + mid);
        const arts = (await A.store.dbList('art:')).map(r => r.data || {})
          .filter(a => a.by === pr.name).sort((a, b) => Number(b.at || 0) - Number(a.at || 0));
        const withCode = arts.find(a => a.code && String(a.code).length > 200) || null;
        const withImg = arts.find(a => a.outsourced && a.outsourced.url) || null;
        let logo = '';
        try {
          if (withImg && withImg.projectId) {
            const sum = A.build.summary(await A.build.get(withImg.projectId));
            const imgFile = (sum.files || []).find(f => /\.(png|jpg|jpeg|webp|gif)$/i.test(f));
            if (imgFile) logo = A.build.fileUrl(withImg.projectId, imgFile);
          }
        } catch (e) {}
        return json({
          now: (wip && !wip.done) ? { kind: wip.kind || 'code', file: wip.file || '', title: wip.title || '', at: wip.at || 0, project: wip.projectId || '' } : null,
          code: withCode ? { file: withCode.file || '', at: withCode.at || 0, code: String(withCode.code).slice(0, 20000), url: (withCode.deploy && withCode.deploy.url) || '', title: withCode.title || '' } : null,
          logo: logo ? { url: logo, model: (withImg.outsourced && withImg.outsourced.model) || '', at: withImg.at || 0 } : null,
        });
      }

      // اسم صاحب الحساب: تغييره في أي وقت
      if (p === '/api/owner-name') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const form = await request.formData().catch(() => null);
        const nm = form ? String(form.get('name') || '').trim().slice(0, 40) : '';
        if (nm) {
          const before = A.identity.ID.me.name;
          await A.store.dbPut('ownername', { name: nm, at: Date.now() });
          A.identity.setOwnerName(nm);
          // نغيّر اسمه في الرسائل المحفوظة كمان (محمد بس، مش محمد شريك)
          if (before && before !== nm) {
            try {
              for (const r of await A.store.dbList('proj:')) {
                const pr = r.data || {};
                if (!Array.isArray(pr.msgs)) continue;
                let ch = false;
                pr.msgs = pr.msgs.map(m => { if (m && m.who === before) { ch = true; return { ...m, who: nm }; } return m; });
                if (ch) await A.store.dbPut('proj:' + pr.id, pr);
              }
              for (const r of await A.store.dbList('grp:')) {
                const gr = r.data || {};
                if (!Array.isArray(gr.msgs)) continue;
                let ch = false;
                gr.msgs = gr.msgs.map(m => { if (m && m.who === before) { ch = true; return { ...m, who: nm }; } return m; });
                if (ch) await A.store.dbPut('grp:' + gr.id, gr);
              }
            } catch (e) {}
          }
        }
        return back(url, String((form && form.get('back')) || '/'));
      }

      // إصلاح: نشر أي ملف متسجل كتسليم ومش منشور
      if (p === '/api/repair') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const b = await request.json().catch(() => ({}));
        const out = await A.work.republish(env, String(b.project || ''));
        return json({ ok: true, published: out });
      }

      // فتح موضوع في الجروب: التلاتة يتكلموا فيه
      if (p === '/api/group/topic') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const b = await request.json().catch(() => ({}));
        const gid3 = String(b.id || '');
        const grp3 = await A.groups.get(gid3);
        if (!grp3) return json({ error: 'مفيش جروب بالرقم ده.' }, 404);
        await env.RUNQ.send({ groupTopic: { id: gid3, topic: String(b.topic || ''), brief: String(b.brief || ''), member: 'instinct' } });
        return json({ ok: true, group: '/g?id=' + gid3, topic: String(b.topic || ''), members: 3 });
      }

      if (p === '/api/group/live') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const grp = await A.groups.get(url.searchParams.get('id') || '');
        if (!grp) return json({ error: 'not found' }, 404);
        const all = grp.msgs || [];
        const n = Number(url.searchParams.get('n') || 0) || 0;
        const last = all[all.length - 1];
        const busy = !!(last && last.me && Date.now() - Number(last.at || 0) < 180000);
        return json({
          total: all.length,
          busy,
          msgs: all.slice(n).map(m => ({
            who: m.who || '', num: m.num || '', text: String(m.text || ''), me: !!m.me,
            time: Number(m.at || 0) ? new Date(Number(m.at)).toLocaleTimeString('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }) : '',
          })),
        });
      }

      if (p === '/api/group') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const form = await request.formData();
        const act = String(form.get('do') || '');
        if (act === 'create') {
          const nm = String(form.get('name') || '').trim();
          if (!nm) return back(url, '/');
          const grp = await A.groups.create(nm);
          return back(url, '/g?id=' + encodeURIComponent(grp.id));
        }
        if (act === 'delete') {
          const delId = String(form.get('id') || '');
          if (delId) await A.groups.remove(delId);
          return back(url, '/');
        }
        const gid2 = String(form.get('id') || '');
        const text2 = String(form.get('text') || '').trim().slice(0, 800);
        const grp2 = await A.groups.get(gid2);
        if (!grp2 || !text2) return back(url, '/g?id=' + encodeURIComponent(gid2));
        await A.groups.post(gid2, { who: A.identity.ID.me.name, num: '01', me: true, text: text2, kind: 'msg' });
        let queued = false;
        try { await env.RUNQ.send({ groupReply: { id: gid2, text: text2, member: 'instinct' } }); queued = true; } catch (e) {}
        if (!queued) ctx.waitUntil(A.groups.answer(gid2, text2).catch(() => {}));
        return back(url, '/g?id=' + encodeURIComponent(gid2));
      }

      if (p === '/' || p === '/projects') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const projects = await A.project.list();
        const arts = (await A.store.dbList('art:')).map(r => r.data || {}).filter(a => a.projectId);
        const sites = (await A.store.dbList('site:')).map(r => A.build.summary(r.data));
        const groups = await A.groups.list();
        return html(A.page.projectsHome({ projects, arts, sites, groups }));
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

      // فحص حقيقي لكل مزود: نداء صغير لكل واحد ونسجل النتيجة
      if (p === '/p') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const pid = url.searchParams.get('id') || '';
        return back(url, '/pd?id=' + encodeURIComponent(pid));
      }

      if (p === '/p-legacy') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const pid = url.searchParams.get('id') || '';
        const proj = await A.project.get(pid);
        if (!proj) return new Response('مفيش مشروع بالرقم ده.', { status: 404 });
        const st = await A.project.statusOf(proj);
        // حالة المشرف والشغل بتاع المشروع ده، جوّه الصفحة نفسها
        let team = [], suplog = [], arts = [], progress = null;
        try {
          const jobs = (await A.store.dbList('jobproj:')).map(r => r.data || {}).filter(j => j.projectId === pid).map(j => j.job);
          const runs = [];
          for (const j of jobs) { const r = await A.store.dbGet('run:' + j); if (r) runs.push(r); }
          const run = runs.sort((a, b) => Number(b.at || 0) - Number(a.at || 0))[0] || null;
          const live = await A.supervisor.state();
          team = ['instinct', 'mohamed', 'zylaro'].map(id => {
            const s2 = live[id] || {};
            const items = (s2.items || []).filter(i => jobs.includes(i.job));
            return { id, cur: items.find(i => i.status !== 'done') || null };
          });
          suplog = (await A.supervisor.readLog()).filter(e => e.job && jobs.includes(e.job)).slice(0, 6);
          arts = (await A.store.dbList('art:')).map(r => r.data || {}).filter(a => a.projectId === pid)
            .sort((a, b) => Number(a.at || 0) - Number(b.at || 0));
          const planItems = (run && Array.isArray(run.pieces)) ? run.pieces : [];
          const stage = String((run && run.stage) || '');
          const stageText = !run ? 'لسه مفيش تنفيذ متسجل'
            : run.status === 'done' ? 'الجولة الأخيرة خلصت كل بنودها — المشروع لسه مفتوح'
            : stage.startsWith('talk') ? 'الاجتماع شغال، وبعدها التنفيذ'
            : stage.startsWith('piece') ? 'بينفذ البنود: ' + stage.replace('piece:', 'بند ') + ' من ' + planItems.length
            : 'شغال';
          progress = {
            stageText,
            done: 0,
            total: planItems.length,
            pieces: planItems.map(it => {
              const nm = A.identity.person(it.by).name;
              const art = arts.find(a => a.by === nm && String(a.title || '') === String(it.title || '')) || null;
              return { n: it.n, title: it.title, by: nm, art };
            }),
          };
          progress.done = progress.pieces.filter(x => x.art).length;
        } catch (e) {}
        let site = null;
        try { site = A.build.summary(await A.build.get(pid)); } catch (e) {}
        return html(A.peoplePage.projectPage({ p: proj, st, cg: A.cg.CHATGPT, team, suplog, arts, progress, site }));
      }

      // صفحة المشروع: كود ChatGPT + كروت التقدم والمشرف واللينك الشغال
      if (p === '/pd') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        const pid2 = url.searchParams.get('id') || '';
        const proj2 = await A.project.get(pid2);
        if (!proj2) return new Response('مفيش مشروع بالرقم ده.', { status: 404 });
        const st2 = await A.project.statusOf(proj2);
        let stage = '', job2 = '', result = '', files = [], site = null, progress = null, team = [], suplog = [];
        try {
          const jobs2 = (await A.store.dbList('jobproj:')).map(r => r.data || {}).filter(j => j.projectId === pid2).sort((a, b) => Number(b.at || 0) - Number(a.at || 0));
          job2 = jobs2[0] ? String(jobs2[0].job) : '';
          const run2 = job2 ? await A.store.dbGet('run:' + job2) : null;
          if (run2) { stage = String(run2.stage || ''); result = String(run2.result || ''); }
          const arts2 = (await A.store.dbList('art:')).map(r => r.data || {}).filter(a => a.projectId === pid2).sort((a, b) => Number(a.at || 0) - Number(b.at || 0));
          files = arts2.map(a => ({ name: a.file || ('piece-' + a.id + '.md'), url: (a.deploy && a.deploy.url) || ('/api/piece?id=' + a.id) }));
          site = A.build.summary(await A.build.get(pid2));
          const planItems = [];
          for (const j of jobs2.slice().reverse()) {
            const rr = j.job === job2 ? run2 : await A.store.dbGet('run:' + j.job);
            if (rr && Array.isArray(rr.pieces)) for (const it of rr.pieces) planItems.push(it);
          }
          const stg = String((run2 && run2.stage) || '');
          const stageText = !run2 ? 'لسه مفيش تنفيذ متسجل'
            : run2.status === 'done' ? 'الجولة الأخيرة خلصت كل بنودها — المشروع لسه مفتوح'
            : stg.startsWith('talk') ? 'الاجتماع شغال، وبعدها التنفيذ'
            : stg.startsWith('piece') ? 'بينفذ البنود: بند ' + stg.replace('piece:', '') + ' من ' + planItems.length
            : 'شغال';
          progress = {
            stageText, total: planItems.length, done: 0,
            pieces: planItems.map(it => {
              const nm = A.identity.person(it.by).name;
              const art2 = arts2.find(a => a.by === nm && String(a.title || '') === String(it.title || '')) || null;
              return { n: it.n, title: it.title, by: nm, art: art2 };
            }),
          };
          progress.done = progress.pieces.filter(x => x.art).length;
          const live2 = await A.supervisor.state();
          const jobIds = jobs2.map(j => j.job);
          team = ['instinct', 'mohamed', 'zylaro'].map(mid => {
            const s2 = live2[mid] || {};
            const items = (s2.items || []).filter(i => jobIds.includes(i.job));
            const cur = items.find(i => i.status !== 'done') || null;
            const nm = A.identity.person(mid);
            return { id: mid, name: nm.name, num: nm.num, cur: cur ? { text: String(cur.task || '').slice(0, 90) + ' · ' + Math.max(1, Math.round(Number(cur.age || 0) / 60000)) + ' دقيقة' } : null };
          });
          suplog = (await A.supervisor.readLog()).filter(e => e.job && jobIds.includes(e.job)).slice(0, 4);
        } catch (e) {}
        return html(A.projectDetail.projectPage({ p: proj2, st: st2, stage, job: job2, result, files, site, progress, team, suplog }));
      }

      // لينك موقع: بنسحبه من اللينك نفسه، وبننشره، وبعدها الأعضاء بيطوّروا عليه
      if (p === '/api/import') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        const link = String(body.url || '').trim();
        if (!link) return json({ error: 'ابعت لينك الموقع.' }, 400);
        let host = '';
        try { host = new URL(link).host; } catch (e) { return json({ error: 'اللينك مش سليم.' }, 400); }
        const proj = await A.project.create({ task: 'تطوير موقع: ' + host, owner: 'instinct', claims: [], kind: 'build', brief: 'الموقع الأصلي: ' + link });
        const got = await A.importsite.pull(proj.id, link);
        await A.project.post(proj.id, { who: 'إنستنكت', num: '00', text: got.ok ? `سحبت الموقع من ${link} ونشرته على ${got.url} — ${got.files} ملف.` : `حاولت أسحب ${link} ومقدرتش: ${got.why}`, kind: 'import' });
        return json({ ok: got.ok, why: got.why || '', project: '/pd?id=' + proj.id, site: got.url || '', files: got.files || 0, title: got.title || '' });
      }

      // مشروع كامل: مشروع + تقسيم + اجتماع + بند بند. البناء هو الشكل الافتراضي.
      if (p === '/api/dev') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        const task = String(body.task || 'تطوير الموقع').slice(0, 300);
        const kind = String(body.kind || 'build') === 'text' ? 'text' : 'build';
        const out = await A.work.start(env, { task, kind, brief: String(body.brief || '') });
        return json({ job: out.job, project: '/p?id=' + out.project.id, kind, pieces: out.pieces.map(x => ({ n: x.n, title: x.title, by: A.identity.person(x.by).name, file: x.file || '' })) });
      }

      // نقاش حقيقي جوه المشروع (عضو لعضو)
      if (p === '/api/discuss') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        const pid = String(body.projectId || '');
        try {
          const out = await A.work.discuss(pid);
          return json({ ok: true, project: '/p?id=' + pid, msgs: (out.msgs || []).length });
        } catch (e) { return json({ error: e.message }, 400); }
      }

      // تحميل ملف البند
      if (p === '/api/piece') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const art = await A.store.dbGet('art:' + (url.searchParams.get('id') || ''));
        if (!art) return new Response('مفيش ملف بالرقم ده.', { status: 404 });
        const name = 'piece-' + art.id + '.md';
        return new Response('# ' + art.title + '\n\n' + art.text + '\n', {
          headers: {
            'content-type': 'text/markdown; charset=utf-8',
            'content-disposition': 'attachment; filename="' + name + '"',
            'cache-control': 'no-store',
          },
        });
      }

      if (p === '/admin/opinions') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        return html(A.opinionsPage.opinionsPage({ rows: await A.opinions.list() }));
      }

      if (p === '/api/opinions') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const f = await request.formData().catch(() => new URLSearchParams());
        const what = String(f.get('do') || 'answer');
        try {
          if (what === 'request') {
            const pid = String(f.get('projectId') || '');
            const proj = pid ? await A.project.get(pid) : null;
            const row = await A.opinions.request({ projectId: pid, projectName: proj ? proj.name : '', question: String(f.get('question') || '') });
            return back(url, pid ? '/p?id=' + encodeURIComponent(pid) : '/admin/opinions');
          }
          await A.opinions.answer(String(f.get('id') || ''), String(f.get('text') || ''));
          return back(url, '/admin/opinions');
        } catch (e) { return json({ error: e.message }, 400); }
      }

      // السطحين اللي اتشالوا: بيحوّلوا على المشاريع بدل ما يفضلوا لينكات ميتة
      if (p === '/desk' || p === '/watch') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        return back(url, '/');
      }

      if (p === '/api/project/live') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const proj = await A.project.get(url.searchParams.get('id') || '');
        if (!proj) return json({ error: 'not found' }, 404);
        const all = proj.msgs || [];
        const n = Number(url.searchParams.get('n') || 0) || 0;
        return json({ total: all.length, msgs: all.slice(n).map(m => ({ ...m, quote: m.replyTo != null && all[m.replyTo] ? { who: all[m.replyTo].who, text: String(all[m.replyTo].text || '').slice(0, 80) } : null })) });
      }

      // كود كتبه ChatGPT (حساب مجاني): شات خاص لكل عضو جوه المشروع، محفوظ لوحده
      if (p === '/api/project/private') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const allowed = ['instinct', 'mohamed', 'zylaro'];
        let body = {};
        if (request.method === 'POST') body = await request.json().catch(() => ({}));
        const pid3 = String(request.method === 'GET' ? url.searchParams.get('id') || '' : body.projectId || '');
        const member = String(request.method === 'GET' ? url.searchParams.get('member') || '' : body.member || '');
        if (!pid3 || !allowed.includes(member)) return json({ error: 'بيانات المشروع أو العضو غير صحيحة.' }, 400);
        const proj3 = await A.project.get(pid3);
        if (!proj3) return json({ error: 'المشروع غير موجود.' }, 404);
        const key = 'projpriv:' + pid3 + ':' + member;
        if (request.method === 'GET') return json({ projectId: pid3, member, messages: (await A.store.dbGet(key)) || [] });
        if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
        const text3 = String(body.text || '').trim().slice(0, 500);
        if (!text3) return json({ error: 'اكتب رسالتك الأول.' }, 400);
        const person = A.identity.person(member);
        const history = (await A.store.dbGet(key)) || [];
        history.push({ who: 'محمد', num: '01', me: true, text: text3, at: Date.now() });
        await A.store.dbPut(key, history.slice(-40));
        try {
          const conversation = history.slice(-12).map(m => ({ role: m.me ? 'user' : 'assistant', content: String(m.text || '').slice(0, 1200) }));
          const response = await A.company.ask(A.company.coordinator(), [
            { role: 'system', content: 'أنت ' + person.name + '، رقمك #' + person.num + '، ودورك: ' + person.role + '. أنت عضو في شركة صغيرة مع محمد. دي محادثة خاصة بينك وبين محمد داخل مشروع محدد. رد بالمصري الطبيعي، بشكل مباشر وعملي. خليك في حدود مشروعك وماتدّعيش إنك نفذت حاجة لسه ما اتنفذتش.' },
            ...conversation,
          ]);
          history.push({ who: person.name, num: person.num, me: false, text: A.company.cleanResult(response.text).slice(0, 2000), at: Date.now() });
          const saved = history.slice(-40);
          await A.store.dbPut(key, saved);
          return json({ ok: true, projectId: pid3, member, messages: saved });
        } catch (e) {
          return json({ error: 'العضو مش قادر يرد دلوقتي. رسالتك محفوظة.', messages: history }, 502);
        }
      }

      if (p === '/api/project') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const f = await request.formData().catch(() => new URLSearchParams());
        const id = String(f.get('id') || '');
        const what = String(f.get('do') || '');
        try {
          if (what === 'rename') await A.project.rename(id, String(f.get('name') || ''));
          else {
            const text = String(f.get('text') || '').trim();
            if (text) {
              await A.project.post(id, { who: 'محمد', num: '01', me: true, text, kind: 'talk' });
              // سؤال؟ عضو بيرد. طلب شغل؟ المشروع بيرجع شغال وبنود جديدة تتنفذ وتتنشر.
              try { await env.RUNQ.send({ follow: { projectId: id, text } }); }
              catch (e) { ctx.waitUntil((async () => { try { await A.work.respond(env, id, text); } catch (e2) {} })()); }
            }
          }
          return back(url, '/p?id=' + encodeURIComponent(id));
        } catch (e) { return json({ error: e.message }, 400); }
      }

      // ملاحظة من باني التطبيق جوّه المشروع (مش من صاحب المشروع) — بتفتح جولة شغل زي رسالته
      if (p === '/api/project/note') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const f = await request.formData().catch(() => new URLSearchParams());
        const id = String(f.get('id') || '');
        const text = String(f.get('text') || '').trim();
        if (!id || !text) return json({ error: 'id and text required' }, 400);
        try {
          await A.project.post(id, { who: 'باني التطبيق', num: '99', me: false, text, kind: 'talk' });
          try { await env.RUNQ.send({ follow: { projectId: id, text } }); }
          catch (e) { ctx.waitUntil((async () => { try { await A.work.respond(env, id, text); } catch (e2) {} })()); }
          return json({ ok: true });
        } catch (e) { return json({ error: e.message }, 400); }
      }

      // كتابة ملف جوّه موقع المشروع (من باني التطبيق) — للمواد المرجعية زي صفحة الريكوردات
      if (p === '/api/project/file') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const f = await request.formData().catch(() => new URLSearchParams());
        const id = String(f.get('id') || '');
        const name = String(f.get('name') || '').replace(/[^a-zA-Z0-9._-]/g, '');
        const body = String(f.get('body') || '');
        if (!id || !name || !body) return json({ error: 'id, name and body required' }, 400);
        try {
          const out = await A.build.put(id, { name, body, by: 'باني التطبيق' });
          await A.project.post(id, { who: 'باني التطبيق', num: '99', me: false, kind: 'talk', text: `حطيت ملف مرجعي في الموقع: ${out.name} — ${out.url}` });
          return json({ ok: true, url: out.url });
        } catch (e) { return json({ error: e.message }, 400); }
      }

      // حالة كل عضو الحقيقية دلوقتي: هو بيعمل إيه في اللحظة دي
      if (p === '/api/team/live') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const pid = url.searchParams.get('project') || '';
        const one = url.searchParams.get('id') || '';
        let beats = [], st = {};
        try { beats = await A.pulse.beats(); } catch (e) {}
        try { st = await A.supervisor.state(); } catch (e) {}
        let jobIds = null;
        if (pid) {
          try { jobIds = (await A.store.dbList('jobproj:')).map(r => r.data || {}).filter(j => j.projectId === pid).map(j => j.job); } catch (e) { jobIds = []; }
        }
        const members = ['instinct', 'mohamed', 'zylaro'].filter(id => !one || id === one).map(id => {
          const b = beats.find(x => x.id === id) || {};
          const s2 = st[id] || {};
          const items = (s2.items || []).filter(i => !jobIds || jobIds.includes(i.job));
          const cur = items.find(i => i.status !== 'done') || null;
          return {
            id, name: b.name || A.identity.person(id).name, num: b.num || A.identity.person(id).num,
            pulse: String(b.text || ''), kind: String(b.kind || ''), at: Number(b.at || 0),
            now: cur ? { task: String(cur.task || '').slice(0, 100), status: cur.status, age: Number(cur.age || 0) } : null,
          };
        });
        return json({ members });
      }

      if (p === '/api/supervise') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method === 'POST') {
          const out = await A.supervisor.tick(env);
          try { await env.RUNQ.send({ tick: true }, { delaySeconds: 60 }); out.chained = true; } catch (e) { out.chained = false; }
          return json(out);
        }
        const hb = await A.store.dbGet('sup:tick').catch(() => null);
        const jerr = await A.store.dbGet('jerr:' + (url.searchParams.get('job') || 'x')).catch(() => null);
        return json({ tick: hb, jerr, state: await A.supervisor.state(), log: await A.supervisor.readLog() });
      }

      if (p === '/api/providers') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const list = A.company.currentProviders();
        const out = [];
        for (const pv of list) {
          const row = { id: pv.id, name: pv.name, model: pv.model || (pv.models || [])[0] || '', ok: false };
          try {
            const r = await A.company.ask(pv, [{ role: 'user', content: 'قل: تمام' }]);
            row.ok = !!String(r.text || '').trim();
            row.sample = String(r.text || '').slice(0, 40);
          } catch (e) { row.err = String((e && e.message) || e).slice(0, 120); }
          out.push(row);
        }
        return json({ count: out.length, providers: out });
      }

      if (p === '/api/quota') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        return json({ caps: A.quota.CAPS, used: await A.quota.summary(), reset: A.quota.resetAt() });
      }

      if (p === '/api/avail') {
        if (request.method === 'POST') {
          if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
          const b = await request.json().catch(() => ({}));
          const until = b.until ? Number(b.until) : (b.hours ? Date.now() + Number(b.hours) * 3600000 : 0);
          await A.avail.set(String(b.member || ''), until, String(b.note || ''));
          return json({ ok: true, status: await A.avail.status(String(b.member || '')) });
        }
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        return json({ all: await A.avail.all() });
      }

      if (p === '/api/search') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const q = url.searchParams.get('q') || '';
        if (url.searchParams.get('engines')) return json({ q, engines: await A.search.engines(q) });
        const out = await A.search.webSearch(q, 4);
        return json({ q, engine: out.engine, results: out.results.map(r => ({ title: r.title, url: r.url, snippet: r.snippet })) });
      }

      // توزيع المهمة: الكلمات المفتاحية بتحدد العضو، ومحدش غيرنا بيدفع حاجة.
      // خانة المهمة: بتفتح مشروع، والأعضاء بيتناقشوا ويقسّموا، وكل بند بيطلع ملف وينشره صاحبه
      if (p === '/api/dispatch') {
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const body = await request.json().catch(() => ({}));
        const text = String(body.task || '').trim();
        if (!text) return json({ error: 'اكتب المهمة الأول.' }, 400);
        const kind = (String(body.kind || '') === 'text' || !/(موقع|تطبيق|صفحة|متجر|لاندنج|واجهة|بورتفوليو|site|app|web|landing|portfolio)/i.test(text)) && String(body.kind || '') !== 'build'
          ? 'text' : 'build';
        const used = await auth.runsUsed(request);
        if (used >= auth.CAP) return json({ error: `حد المهام اليومي (${auth.CAP}) خلص. جرّب بكرة.` }, 429);
        try {
          const out = await A.work.start(env, { task: text, kind, brief: String(body.brief || '') });
          await auth.recordRun(request, out.job);
          return json({
            job: out.job, kind, project: '/p?id=' + out.project.id, url: '/p?id=' + out.project.id,
            pieces: out.pieces.map(x => ({ n: x.n, title: x.title, by: A.identity.person(x.by).name, file: x.file || '' })),
          }, 200, [auth.bumpRunsCookie(request)]);
        } catch (e) {
          return json({ error: e.message || 'تعذر فتح المشروع.' }, 400);
        }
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
        const outside = await A.outside.thread();
        const round = await A.round.last();
        return html(A.meetingPage.meetingPage({ meeting: meet, job, outside, round }));
      }

      if (p === '/api/outside') {
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const body = await request.json().catch(() => ({}));
        try {
          const rec = await A.outside.exchange(String(body.topic || ''), String(body.manager || ''));
          return json({ ok: true, brief: rec.brief, topic: rec.topic, model: rec.model });
        } catch (e) {
          return json({ error: e.message || 'مش قادر أجيب رأي خارجي دلوقتي.' }, 400);
        }
      }

      if (p === '/api/say') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        try {
          const text = String(body.text || '').trim();
          if (!text) return json({ error: 'اكتب رسالة أولا.' }, 400);
          const n = await A.meet.appendTurn({ w: 'محمد', me: true, t: text });
          if (body.job) { try { await A.store.dbPut('steer', { job: String(body.job), text: text.slice(0, 300), at: Date.now() }); } catch (e) {} }
          ctx.waitUntil(A.meet.replyRound().catch(() => {}));
          return json({ ok: true, n, live: true });
        } catch (e) {
          return json({ error: e.message || 'مشكلة مؤقتة.' }, 400);
        }
      }

      if (p === '/api/meet/live') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const out = await A.meet.turns(Number(url.searchParams.get('n') || 0));
        return json(out);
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
        const pulseRow = await A.store.dbGet('pulse:' + id);
        const qs = await A.quota.summary();
        const liveAll = await A.supervisor.state();
        const page = p === '/agent'
          ? A.peoplePage.agentPage({ id, steps, rooms, lastJob: job, pulse: pulseRow || null, quota: qs[id] || null, live: liveAll[id] || null })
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
        // النقاش والبنود والملفات — الصفحة ما تبقاش فاضية أبدًا
        const jp = await A.store.dbGet('jobproj:' + id);
        const proj = jp && jp.projectId ? await A.project.get(jp.projectId) : null;
        const arts = (await A.store.dbList('art:')).map(r => r.data || {}).filter(a => a.job === id);
        const discussion = proj ? (proj.msgs || []) : [];
        const inline = String(run.result || '').trim() || arts.map(a => '## ' + a.title + '\n\n' + a.text).join('\n\n');
        return html(A.jobPage.jobPage({
          job: id, run, img: img ? { at: img.at } : null,
          file: file ? { name: file.name } : null,
          discussion, pieces: arts.map(a => ({ title: a.title, by: a.by, num: a.num, id: a.id })),
          inline,
        }));
      }

      // مساهمة عضو (زي كود من ChatGPT) في نقاش المشروع
      if (p === '/api/contribute') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
        const body = await request.json().catch(() => ({}));
        const pid = String(body.projectId || '');
        if (!pid) return json({ error: 'projectId مطلوب' }, 400);
        await A.project.post(pid, { who: String(body.who || 'عضو'), num: String(body.num || ''), text: String(body.text || '').slice(0, 1500), kind: 'contribution' });
        return json({ ok: true });
      }

      // صفحة المهمة اللي كتبها ChatGPT (حساب مجاني)
      if (p === '/task') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        return new Response(A.chatgptPage.CHATGPT_TASK_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }

      // نفس شكل البيانات اللي الصفحة بتطلبه
      // كود كتبه ChatGPT (حساب مجاني): نسخة صفحة المهمة بتاعته، على /task2 لحد ما تتأكد
      if (p === '/task2') {
        if (!auth.isAuthed(request)) return back(url, '/api/login');
        return html(A.chatgptTask2.CHATGPT_TASK_PAGE);
      }

      if (p === '/api/task') {
        if (!auth.isAuthed(request)) return json({ error: 'locked' }, 401);
        const id = url.searchParams.get('id') || '';
        const run = id ? await A.store.dbGet('run:' + id) : null;
        if (!run) return json({ error: 'not found' }, 404);
        const jp = await A.store.dbGet('jobproj:' + id);
        const proj = jp && jp.projectId ? await A.project.get(jp.projectId) : null;
        const arts = (await A.store.dbList('art:')).map(r => r.data || {}).filter(a => a.job === id);
        const messages = ((proj && proj.msgs) || []).map(m => ({ author: String(m.who || '') + (m.num ? ' #' + m.num : ''), text: String(m.text || ''), at: m.at ? new Date(Number(m.at)).toISOString() : '' }));
        const resultText = String(run.result || '').trim() || arts.map(a => a.title + '\n' + a.text).join('\n\n');
        const files = arts.map(a => ({ name: 'piece-' + a.id + '.md', url: '/api/piece?id=' + a.id }));
        return json({
          title: String(run.task || ''),
          status: run.status === 'done' ? 'خلص' : run.status === 'error' ? 'وقف' : 'شغال',
          messages,
          result_text: resultText,
          files,
        });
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

  // كل دقيقة: المشرف بيمشي على الشغل، من غير ما حد يفتح الصفحة
  async scheduled(event, env, ctx) {
    const A = await app(env);
    try { await A.supervisor.tick(env); } catch (e) { console.log('supervisor tick failed', e && e.message); }
  },

  async queue(batch, env) {
    const A = await app(env);
    // نبضة المشرف: كل رسالة tick بتشغّل المشرف وتبعت اللي بعدها بعد دقيقة
    const rest = [];
    let tickQueued = false;
    for (const m of batch.messages || []) {
      const body = (() => { try { return m.body || {}; } catch (e) { return {}; } })();
      if (body && body.groupTopic && body.groupTopic.id) {
        const gt = body.groupTopic;
        try { await A.groups.topicTurn(gt.id, { topic: gt.topic || '', brief: gt.brief || '', member: gt.member || 'instinct' }); }
        catch (e) { console.log('topic turn failed', e && e.message); }
        const nxt = A.groups.nextMember(gt.member || 'instinct');
        if (nxt) { try { await env.RUNQ.send({ groupTopic: { id: gt.id, topic: gt.topic || '', brief: gt.brief || '', member: nxt } }); } catch (e) { console.log('topic chain failed', e && e.message); } }
        m.ack();
        continue;
      }
      if (body && body.groupReply && body.groupReply.id) {
        const gr = body.groupReply;
        try { await A.groups.replyOne(gr.id, gr.text || '', gr.member || 'instinct'); }
        catch (e) { console.log('group reply failed', e && e.message); }
        const nx = A.groups.nextMember(gr.member || 'instinct');
        if (nx) { try { await env.RUNQ.send({ groupReply: { id: gr.id, text: gr.text || '', member: nx } }); } catch (e) { console.log('group chain failed', e && e.message); } }
        m.ack();
        continue;
      }
      if (body && body.follow && body.follow.projectId) {
        try { await A.work.respond(env, body.follow.projectId, body.follow.text); }
        catch (e) { console.log('follow failed', e && e.message); }
        m.ack();
        continue;
      }
      if (body && body.tick) {
        try { await A.supervisor.tick(env); } catch (e) { console.log('tick failed', e && e.message); }
        if (!tickQueued) { try { await env.RUNQ.send({ tick: true }, { delaySeconds: 60 }); } catch (e) { console.log('requeue failed', e && e.message); } tickQueued = true; }
        m.ack();
        continue;
      }
      rest.push(m);
    }
    for (const msg of rest) {
      try { await A.steps.handleStep(env, msg.body); msg.ack(); }
      catch (e) {
        const b = (() => { try { return msg.body || {}; } catch (x) { return {}; } })();
        const why = String((e && e.message) || e).slice(0, 300);
        console.log('step failed', b && b.job, b && b.kind, b && b.phase, why);
        try { await A.store.dbPut('jerr:' + (b.job || 'x'), { job: b.job, kind: b.kind, phase: b.phase, why, at: Date.now() }); } catch (x) {}
        msg.retry();
      }
    }
  },

  async __legacyQueue(batch, env) {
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
