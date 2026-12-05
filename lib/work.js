// تنفيذ حقيقي: التقسيم بيتحوّل بنود، وكل بند بيتنفذ بمكالمة موديل، وبيطلع ملف،
// والعضو بيعلن "خلصت الجزء ده" في شات المشروع والاجتماع، وبعدها بيكمل للبند اللي بعده على طول.
import { dbGet, dbPut, dbList } from './store.js';
import { newJobId } from './job.js';
import * as build from './build.js';
import * as art from './art.js';
import { beat } from './pulse.js';
import { ask, cleanResult, coordinator, gptSeat, currentProviders } from './company.js';
import { ID } from './identity.js';
import * as project from './project.js';

const ART = (id) => 'art:' + id;
export const newArtId = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const send = async (env, msg) => { if (env && env.RUNQ) await env.RUNQ.send(msg); };

const MEMBERS = ['instinct', 'mohamed', 'zylaro'];
// كل عضو على مقعد مزوّد مختلف لما يكون فيه أكتر من مزوّد شغال، عشان الكلام ما يطلعش نسخة من بعضه
const seatFor = (id) => {
  try {
    const list = (currentProviders() || []).filter(p => p && !p.demo);
    const i = Math.max(0, MEMBERS.indexOf(id));
    if (list.length > 1) return list[i % list.length];
  } catch (e) {}
  return gptSeat();
};
const persona = (id) => {
  const p = ID[id] || ID.instinct;
  return `أنت ${p.name}${p.num ? ' #' + p.num : ''}، ${p.role}، في فريق صغير مع محمد صاحب القرار. بتكتب مصري طبيعي ومباشر، من غير أي كلام عن إنك نموذج أو AI.`;
};

// الملفات المنشورة دلوقتي في المشروع (من نص الحالة اللي بيتبعت للتقسيم)
const existingList = (brief) => {
  const m = String(brief || '').match(/الصفحات المنشورة دلوقتي:\s*([^\n]*)/);
  if (!m) return [];
  return m[1].split(/[،,]/).map(x => x.trim().toLowerCase().replace(/[\s.]+$/, '')).filter(f => /\.html$/.test(f));
};

// تقسيم مشروع بناء: كل بند صفحة بملف، وأول ملف لازم يكون index.html
export async function buildPlan(task, brief = '', files = []) {
  let lines = [];
  try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: 'أنت منسق فريق بيبني مواقع. بتقسّم الطلب لبنود تنفيذ، من بند واحد لـ٣ على قد المطلوب بالظبط. لو الموقع فيه ملفات منشورة، كل بند لازم يختار اسم ملف من الملفات الموجودة دي بالظبط وممنوع تخترع ملف جديد. وممنوع تخترع شغل الطلب مش طالبه. ردك سطر لكل بند بالشكل: عضو|اسم-الملف.html|عنوان البند|أول خطوة' },
      { role: 'user', content: `المطلوب: "${task}"\nحالة الموقع الحالي: ${brief}\n${existingList(brief) ? 'الملفات الموجودة: ' + existingList(brief).join('، ') + '. اختار منها بالظبط.\n' : ''}قسّمها على قد المطلوب، ومن غير بنود زيادة.` },
    ]);
    const txt = cleanResult(r.text);
    for (const line of txt.split('\n')) {
      const parts = line.split('|').map(x => x.trim()).filter(Boolean);
      if (parts.length >= 2) lines.push({ by: parts[0], file: parts[1], title: (parts[2] || parts[1]).slice(0, 80), first: (parts[3] || '').slice(0, 120) });
    }
  } catch (e) {}
  if (!lines.length) {
    lines = [
      { by: ID.instinct.name, file: 'index.html', title: 'الصفحة الرئيسية', first: 'نبني الصفحة الأولى' },
      { by: ID.mohamed.name, file: 'about.html', title: 'صفحة الخدمات', first: 'نكتب الخدمات' },
      { by: ID.zylaro.name, file: 'contact.html', title: 'صفحة التواصل', first: 'نعمل صفحة تواصل' },
    ];
  }
  // مشروع فيه صفحات منشورة: البنود تختار من الموجود بس، ومن غير تكرار نفس الملف
  const have = (Array.isArray(files) && files.length) ? files.map(f => String(f).toLowerCase()) : existingList(brief);
  if (have.length) {
    const norm = (f) => String(f || '').toLowerCase().replace(/[^a-z0-9._-]/g, '');
    const pick = (f) => {
      const s2 = norm(f);
      return have.find(h => h === s2)
        || have.find(h => s2 && h.replace(/\.html$/, '') === s2.replace(/\.html$/, ''))
        || '';
    };
    lines = lines.map(x => ({ ...x, file: pick(x.file) })).filter(x => x.file);
    const used = new Set();
    lines = lines.filter(x => (used.has(x.file) ? false : (used.add(x.file), true)));
    if (!lines.length) lines = [{ by: ID.instinct.name, file: have[0], title: 'تعديل الصفحة المطلوبة', first: 'نعمل التعديل المطلوب' }];
  }
  const seen = new Set();
  const out = lines.slice(0, 3).map((x, i) => {
    const found = MEMBERS.find(m => ID[m].name === x.by || m === x.by) || MEMBERS[i % MEMBERS.length];
    let f = String(x.file || '').toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (!/\.html$/.test(f)) f = (f.replace(/\.+$/, '') || 'page' + (i + 1)) + '.html';
    while (seen.has(f)) f = f.replace(/\.html$/, '') + '-' + (i + 1) + '.html';
    seen.add(f);
    return { n: i + 1, by: found, file: f, title: x.title, first: x.first };
  });
  if (!have.length && !out.some(x => x.file === 'index.html')) out[0].file = 'index.html';
  return out;
}

// تشغيل مشروع من أوله: مشروع، تقسيم، اجتماع ٣ أدوار، وبعدها بند بند
export async function start(env, { task, kind = 'text', brief = '', claims = [] } = {}) {
  const proj = await project.create({ task, owner: 'instinct', claims, kind, brief });
  const pieces = kind === 'build' ? await buildPlan(task, brief) : await plan(task);
  for (const it of pieces) {
    const nm = (ID[it.by] || ID.instinct).name;
    await project.post(proj.id, { who: 'إنستنكت', num: '00', text: `التقسيم: ${it.title}${it.file ? ' — ' + it.file : ''} → ${nm}`, kind: 'split' });
  }
  const job = newJobId();
  const at = Date.now();
  await dbPut('run:' + job, { job, task, status: 'running', stage: 'talk:1', projectId: proj.id, pieces, kind, brief, at });
  await dbPut('jidx:' + job, { job, task: String(task || '').slice(0, 120), status: 'running', stage: 'talk:1', at, upd: at });
  await dbPut('jobproj:' + job, { job, projectId: proj.id, at });
  if (env && env.RUNQ && typeof env.RUNQ.send === 'function') await env.RUNQ.send({ jobId: job, step: 'talk:1' });
  return { project: proj, job, pieces };
}

// سؤال في الشات: عضو بيرد عليه في سطرين، من غير ما يفتح شغل ولا بنود
export async function answer(projectId, memberId, question) {
  const id = MEMBERS.includes(memberId) ? memberId : 'instinct';
  const me = ID[id] || ID.instinct;
  const cur = await project.get(projectId);
  let text = '';
  try {
    const seat = gptSeat();
    const thread = ((cur && cur.msgs) || []).slice(-6).map(m => `${m.who}: ${m.text}`).join('\n');
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: `${persona(id)} محمد بيسألك سؤال في شات المشروع. رد عليه على طول في سطرين أو تلاتة، بالمصري، وخلّي بالك إن ده سؤال مش طلب شغل — متقولش إنك هتفتح بنود ولا هتوزّع شغل.` },
      { role: 'user', content: `المشروع: "${(cur && cur.task) || ''}"\nآخر الكلام:\n${thread}\n\nسؤاله: "${String(question || '').slice(0, 300)}"` },
    ]);
    text = cleanResult(r.text).slice(0, 800);
  } catch (e) { text = 'معلش، مش قادر أرد دلوقتي — جرّب تسألني تاني بعد شوية.'; }
  await project.post(projectId, { who: me.name, num: me.num, text, kind: 'reply' });
  return text;
}

// رسالة من محمد: سؤال؟ رد. طلب شغل؟ المشروع يرجع شغال وبنود جديدة تتنفذ وتتنشر.
export async function respond(env, projectId, text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const WORK = /(طوّ?ر|طوّروا|اعمل|إعمل|اعملوا|ضيف|ضيفوا|أضف|غيّر|غيروا|عدّ?ل|عدلوا|صلّ?ح|صلحوا|ابن|ابنوا|حسّ?ن|حسنوا|حدّ?ث|حدثوا|انشر|انشروا|نفّ?ذ|نفذوا|ضيفلي|زود|زوّد)/;
  if (!WORK.test(t)) return { answered: true, text: await answer(projectId, 'instinct', t) };
  return followUp(env, projectId, t);
}

// تقسيم المهمة لبنود، كل بند لعضو واحد// تقسيم المهمة لبنود، كل بند لعضو واحد
// طلب شغل جديد في مشروع: المشروع بيرجع شغال، والأعضاء بيقسّموا الطلب لبند جديد،
// والبنود القديمة وملفاتها بتفضل زي ما هي.
export async function followUp(env, projectId, instruction) {
  const proj = await project.get(projectId);
  if (!proj) return null;
  const text = String(instruction || '').trim().slice(0, 500);
  if (!text) return null;
  await dbPut('proj:' + proj.id, { ...proj, status: 'running', upd: Date.now() });
  const kind = proj.kind === 'build' ? 'build' : 'text';
  let brief = String(proj.brief || '');
  let have = [];
  if (kind === 'build') {
    try {
      const site = await build.get(proj.id);
      const names = Object.keys(site.files || {});
      have = names.filter(n => /\.html$/i.test(n));
      if (names.length) brief += '\nالصفحات المنشورة دلوقتي: ' + names.join('، ') + '. لو التعديل على صفحة موجودة استخدم نفس اسم ملفها؛ صفحة جديدة مسموحة بس لو الطلب طالب صفحة جديدة صريح.';
    } catch (e) {}
  }
  const pieces = kind === 'build' ? await buildPlan(text, brief, have) : await plan(text);
  for (const it of pieces) {
    const nm = (ID[it.by] || ID.instinct).name;
    await project.post(proj.id, { who: 'إنستنكت', num: '00', text: `طلب جديد من محمد: ${text.slice(0, 120)}\nالتقسيم: ${it.title}${it.file ? ' — ' + it.file : ''} → ${nm}`, kind: 'split' });
  }
  const job = newJobId();
  const at = Date.now();
  await dbPut('run:' + job, { job, task: text, status: 'running', stage: 'talk:1', projectId: proj.id, pieces, kind, brief, at });
  await dbPut('jidx:' + job, { job, task: String(text).slice(0, 120), status: 'running', stage: 'talk:1', at, upd: at });
  await dbPut('jobproj:' + job, { job, projectId: proj.id, at });
  if (env && env.RUNQ && typeof env.RUNQ.send === 'function') await env.RUNQ.send({ jobId: job, step: 'talk:1' });
  return { job, pieces };
}

export async function plan(task) {
  const lines = [];
  try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: 'أنت منسق فريق. بتقسّم الطلب لبنود تنفيذ، من بند واحد لـ٣ بنود على قد المطلوب بالظبط. ممنوع تخترع شغل زيادة عن الطلب، وكل بند لازم يخدم حاجة مطلوبة صريح. ردك سطر لكل بند بالشكل: عضو|عنوان البند|أول خطوة' },
      { role: 'user', content: `المهمة: "${task}"\nالأعضاء: ${MEMBERS.map(m => ID[m].name).join('، ')}. قسّمها على قد المطلوب، ومن غير بنود زيادة.` },
    ]);
    const txt = cleanResult(r.text);
    for (const line of txt.split('\n')) {
      const parts = line.split('|').map(x => x.trim()).filter(Boolean);
      if (parts.length >= 2) lines.push({ by: parts[0], title: parts[1].slice(0, 80), first: (parts[2] || '').slice(0, 120) });
    }
  } catch (e) {}
  if (!lines.length) {
    lines.push(
      { by: ID.instinct.name, title: 'تنفيذ البند الأول: توصيل الشغل بالشات', first: 'نكتب البند الأول وننفذه' },
      { by: ID.mohamed.name, title: 'كتابة المحتوى النهائي', first: 'نجمع المطلوب ونكتب' },
      { by: ID.zylaro.name, title: 'المراجعة والتسليم', first: 'نراجع ونطلع الملف' },
    );
  }
  return lines.slice(0, 3).map((x, i) => {
    const found = MEMBERS.find(m => ID[m].name === x.by || m === x.by) || MEMBERS[i % MEMBERS.length];
    return { n: i + 1, by: found, title: x.title, first: x.first };
  });
}

// تنفيذ بند واحد: مكالمة موديل، ملف، وإعلان في الشات
export async function piece(env, { projectId, job, task, item, kind = '', brief = '', files = [] }) {
  const p = ID[item.by] || ID.instinct;
  let text = '';
  let code = '';
  if (kind === 'build') {
    // بند بناء: المطلوب ملف HTML شغال، والعضو بينشره بنفسه على طول
    const file = item.file || 'index.html';
    try { if (projectId) await project.post(projectId, { who: p.name, num: p.num, text: `بدأت الشغل على «${item.title}» — بكتب ${file} دلوقتي…`, kind: 'working' }); } catch (e) {}
    try { await beat(item.by, 'بيكتب ' + file + ' — ' + String(item.title || '').slice(0, 50), 'work'); } catch (e) {}
    try { await dbPut('wip:' + item.by, { at: Date.now(), kind: 'code', file, projectId, title: item.title || '', done: false }); } catch (e) {}
    try {
      const seat = gptSeat();
      const others = (files || []).filter(f => f && f !== item.file).join('، ');
      const r = await ask(seat || coordinator(), [
        { role: 'system', content: `${persona(item.by)} إنت بتسلّم صفحة ويب كاملة في ملف واحد. الملف فيه HTML وCSS وJS كله جواه، RTL، موبايل أولاً، عربي، ومن غير أي مكتبة خارجية ولا صورة من النت. لازم الكود يشتغل لوحده. لو الصفحة محتاجة لوجو أو صورة، سيب مكانها <img src=\"logo.png\" alt=\"لوجو\"> ومتحاولش ترسم لوجو بـ CSS ولا تحط اسم في دايرة؛ الصورة بتيجي من مزوّد خارجي وبنقول مين عملها. اكتب الملف جوه بلوك واحد يبدأ بـ \`\`\`html وينتهي بـ \`\`\`، وبعده سطر واحد بالعربي تقول إيه اللي عملته.` },
        { role: 'user', content: `المشروع: "${task}"\nحالة الموقع الحالي: ${brief}\nصفحتك إنت: "${item.title}" — اسم الملف: ${item.file}\nصفحات الموقع التانية: ${others || 'مفيش'}\nاكتب ${item.file} كامل، وحط لينكات للصفحات التانية في النافبار.` },
      ]);
      const raw = cleanResult(r.text);
      const m = raw.match(/```(?:html|HTML)?\s*([\s\S]*?)```/);
      let got = (m ? m[1] : (/(<!doctype|<html[\s>])/i.test(raw) ? raw : '')).trim();
      // لو الموديل رجّع جزء من غير <html>، بنغلّفه بدل ما نضيّع الصفحة
      if (got && !/<html[\s>]/i.test(got)) {
        const b = (got.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || [])[1];
        const frag = String(b || got).trim();
        if (/<(div|section|header|main|nav|h1|h2|p|style|table|ul|form)\b/i.test(frag)) {
          got = '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + String(item.title || '').replace(/[<>]/g, '') + '</title>\n</head>\n<body>\n' + frag + '\n</body>\n</html>';
        }
      }
      code = got;
      text = raw.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim().slice(0, 600) || 'كتبت الصفحة.';
      if (code && projectId) {
        try {
          await project.post(projectId, { who: p.name, num: p.num, text: `ده الكود اللي كتبته في ${file} (أول ${Math.min(900, code.length)} حرف من ${code.length}):\n` + code.slice(0, 900) + (code.length > 900 ? '\n…' : ''), kind: 'code' });
        } catch (e) {}
      }
    } catch (e) {
      text = 'مش قادر أكتب الصفحة دلوقتي: ' + String((e && e.message) || e).slice(0, 120);
    }
  } else try {
    const seat = gptSeat();
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: `${persona(item.by)} بتسلم بند واحد النهارده، وبترد بالعربي المصري في حدود ١٢ سطر، بدون عناوين إنجليزية.` },
      { role: 'user', content: `المشروع: "${task}"\nبندك إنت: "${item.title}"\nأول خطوة كانت: ${item.first}\nنفّذ البند واكتب اللي عملته بالتفصيل اللي ينفع يتحوّل ملف.` },
    ]);
    text = cleanResult(r.text).slice(0, 3000);
  } catch (e) {
    text = 'مش قادر أنفذ البند دلوقتي: ' + String((e && e.message) || e).slice(0, 120);
  }
  const artId = newArtId();
  // النشر: العضو بينشر ملفه بنفسه، واللينك بيتسجل مع البند
  let deploy = null;
  let outsourced = null;
  // محتاج صورة أو لوجو؟ بنجيبها من مزوّد خارجي، وبنقول مين عملها
  if (kind === 'build' && (item.n === 1 || /(لوجو|شعار|logo)/i.test(String(item.title))) && /(لوجو|شعار|صورة|صور|تصميم|بوستر|بانر|أيقونة|logo|image|poster|banner|icon)/i.test(String(task) + ' ' + String(item.title) + ' ' + code.slice(0, 1500))) {
    try {
      try { if (projectId) await project.post(projectId, { who: p.name, num: p.num, text: 'بجيب اللوجو من مزوّد خارجي (Workers AI) دلوقتي…', kind: 'working' }); } catch (e) {}
      try { await beat(item.by, 'بيجيب لوجو من Workers AI', 'image'); } catch (e) {}
      try { await dbPut('wip:' + item.by, { at: Date.now(), kind: 'image', file: 'logo.png', projectId, title: 'لوجو', done: false }); } catch (e) {}
      const g = await art.generateImage(env, { job: job + '-img', prompt: `لوجو بسيط ومسطح لمشروع: ${String(task).slice(0, 120)}. من غير نص كتير، خلفية سادة.` });
      if (g.ok) {
        const img = await art.loadImage(job + '-img');
        if (img && img.b64) {
          const pub = await build.putImage(projectId, { name: 'logo.png', b64: img.b64, mime: img.mime || 'image/png', by: p.name, provider: 'Workers AI', model: g.model });
          outsourced = { provider: 'Workers AI', model: g.model, url: pub.url, at: Date.now() };
          try { await project.post(projectId, { who: p.name, num: p.num, text: `اللوجو جاهز — عمله ${g.model} على Workers AI`, file: pub.url, kind: 'image' }); } catch (e) {}
          try { await dbPut('wip:' + item.by, { at: Date.now(), kind: 'code', file, projectId, title: item.title || '', done: false }); } catch (e) {}
          if (!/logo\.png/i.test(code)) {
            code = code.replace(/<body([^>]*)>/i, `<body$1><div style="text-align:center;padding:18px 12px"><img src="logo.png" alt="لوجو" style="max-width:170px;height:auto"><div style="font-size:11px;color:#6b7280;margin-top:6px">اللوجو من Workers AI · ${g.model}</div></div>`);
          }
        }
      } else {
        outsourced = { provider: 'Workers AI', error: g.why || 'مفيش صورة', at: Date.now() };
      }
    } catch (e) {
      outsourced = { provider: 'Workers AI', error: String((e && e.message) || e).slice(0, 120), at: Date.now() };
    }
  }
  // لو الصورة ما جتش من بره، بنشيل مكانها المكسور بدل ما الصفحة تطلع بصور مقطوعة
  if (kind === 'build' && !(outsourced && outsourced.url) && /logo\.png/i.test(code)) {
    code = code.replace(/<img[^>]*logo\.png[^>]*>/gi, '<div style="font-weight:900;font-size:20px;color:#0f3d3e;padding:8px">' + String(task || '').slice(0, 30) + '</div>');
  }
  if (kind === 'build') {
    const ok = /<html[\s>]/i.test(code) && code.length > 200;
    if (ok) {
      try {
        const pub = await build.put(projectId, { name: item.file || 'index.html', body: code, by: p.name, piece: item.n });
        deploy = { url: pub.url, at: Date.now(), by: p.name, file: pub.name };
      } catch (e) {
        deploy = { error: String((e && e.message) || e).slice(0, 120), at: Date.now(), by: p.name };
      }
    }
  }
  await dbPut(ART(artId), { id: artId, title: item.title, by: p.name, num: p.num, text, code: code || '', file: item.file || '', job, projectId, at: Date.now(), deploy, outsourced });
  try { await beat(item.by, deploy && deploy.url ? 'نشر ' + (item.file || '') + ' على النت' : 'سلّم ' + String(item.title || '').slice(0, 40), deploy && deploy.url ? 'done' : 'work'); } catch (e) {}
  const link = '/api/piece?id=' + artId;
  if (projectId) {
    const outLine = outsourced && outsourced.model
      ? `\nالصورة/اللوجو ده اتعمل بره عند ${outsourced.provider} (موديل ${outsourced.model}) — مش رسم مني.`
      : outsourced && outsourced.error
        ? `\nحاولت أجيب صورة من ${outsourced.provider} بس مش اتوفقت: ${String(outsourced.error).slice(0, 80)}.`
        : '';
    const msg = deploy && deploy.url
      ? `خلصت الجزء ده: ${item.title}\nخلاص جاهز — كل حاجة تمام\nالصفحة شغالة على: ${deploy.url}${outLine}`
      : kind === 'build'
        ? `حاولت أسلّم ${item.title} بس الكود اللي طلع مش ملف HTML صالح، فمش منشور.`
        : `خلصت الجزء ده: ${item.title}`;
    await project.post(projectId, { who: p.name, num: p.num, text: msg, file: link, artId, kind: 'done-piece', url: (deploy && deploy.url) || '' });
  }
  try {
    const { appendTurn } = await import('./meet.js');
    await appendTurn({ w: p.name, num: p.num, t: `خلصت الجزء ده: ${item.title} — ${deploy && deploy.url ? 'شغال على ' + deploy.url : 'الملف: ' + link}` });
  } catch (e) {}
  try { await dbPut('wip:' + item.by, { at: Date.now(), kind: '', file: '', projectId, title: '', done: true }); } catch (e) {}
  return { artId, link, text, code, deploy, outsourced };
}

// المشروع ما بيخلصش أبداً: بنقفل الجولة الحالية وبيفضل مفتوح للتطوير
// أي ملف اتسجل كتسليم ومش منشور: بننشره بدل ما يفضل 404
export async function republish(env, projectId) {
  const pid = String(projectId || '');
  const arts = (await dbList('art:')).map(r => r.data || {}).filter(a => a.projectId === pid && a.id);
  const done = [];
  for (const a of arts) {
    if (a.deploy && a.deploy.url) continue;
    let code = String(a.code || '');
    if (!code || code.length < 200) continue;
    if (!/<html[\s>]/i.test(code)) {
      const b = (code.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || [])[1];
      const frag = String(b || code).trim();
      if (!/<(div|section|header|main|nav|h1|h2|p|style|table|ul|form)\b/i.test(frag)) continue;
      code = '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + String(a.title || '').replace(/[<>]/g, '') + '</title>\n</head>\n<body>\n' + frag + '\n</body>\n</html>';
    }
    try {
      const pub = await build.put(pid, { name: a.file || 'index.html', body: code, by: a.by || '', piece: Number(a.piece || 0) });
      await dbPut(ART(a.id), { ...a, code, deploy: { url: pub.url, at: Date.now(), by: a.by || '', file: pub.name, repaired: true } });
      done.push({ id: a.id, file: pub.name, url: pub.url });
    } catch (e) {}
  }
  // اللي اتسجل من غير كود أصلاً: بنعيد تنفيذ البند نفسه عشان الملف يبقى على النت
  const retry = arts.filter(a => (!a.deploy || !a.deploy.url) && (!a.code || String(a.code).length < 200));
  for (const a of retry) {
    try {
      const proj = await project.get(pid);
      const who = Object.values(ID).find(x => x && x.name === a.by) || ID.instinct;
      const out = await piece(env, {
        projectId: pid, job: a.job || '', task: proj ? proj.task : '',
        item: { n: Number(a.piece || 0), title: a.title || '', by: who.id, file: a.file || 'index.html' },
        kind: 'build', brief: '',
      });
      if (out && out.deploy && out.deploy.url) {
        await dbPut(ART(a.id), { ...a, deploy: { ...out.deploy, repaired: true, replacedBy: out.artId } });
        done.push({ id: a.id, file: out.deploy.file || a.file, url: out.deploy.url, rerun: true });
      }
    } catch (e) {}
  }
  if (done.length) {
    try { await project.post(pid, { who: 'إنستنكت', num: '00', kind: 'repair', text: 'نشرت ملفات كانت متسجلة كتسليم وناقصة على النت: ' + done.map(d => d.file + ' → ' + d.url).join(' · ') }); } catch (e) {}
  }
  return done;
}

export async function close(projectId) {
  const p = await project.get(projectId);
  const rounds = Number((p && p.rounds) || 0) + 1;
  await project.post(projectId, { who: 'إنستنكت', num: '00', text: 'الجولة دي خلصت وكل ملف في مكانه فوق. المشروع مفتوح زي ما هو — أي وقت تقول "طوّروا كذا" أكمل عليه من غير ما أضيّع أي حاجة.', kind: 'round-done' });
  const p2 = await project.get(projectId);
  if (p2) await dbPut('proj:' + p2.id, { ...p2, status: 'open', rounds, lastDelivery: Date.now(), upd: Date.now() });
}

// نقاش حقيقي جوه المشروع: كل عضو بيتكلم بنفسه وبيرد على اللي قبله بالاسم
export async function discuss(projectId, { members = MEMBERS } = {}) {
  const p = await project.get(projectId);
  if (!p) throw new Error('مفيش مشروع بالرقم ده.');
  for (const id of members) {
    const me = ID[id] || ID.instinct;
    const cur = await project.get(projectId);
    const thread = (cur.msgs || []).slice(-8).map(m => `${m.who}: ${m.text}`).join('\n');
    const prev = [...(cur.msgs || [])].reverse().find(m => m.who !== me.name && m.kind !== 'split');
    let text = '';
    try {
      const seat = gptSeat();
      const r = await ask(seat || coordinator(), [
        { role: 'system', content: `${persona(id)} إنت في اجتماع شغل على المشروع ده. بتتكلم مصري طبيعي في 3 سطور قصيرة. قواعد صارمة: ممنوع تبدأ بموافقة أو تأييد (زي «تمام» أو «كلامك مظبوط»)، ممنوع ترد على حد بالاسم، وممنوع تعيد فكرة قالها اللي قبلك — قول حاجة جديدة تخص شغلك إنت.` },
        { role: 'user', content: `المشروع: "${cur.task}"\nالمحادثة:\n${thread}\n\nاكتب بالشكل ده بالظبط:\nشغلي: <إيه اللي هتعمله في الجزء اللي يخصك>\nقراري: <قرار واحد محدد>\nمحتاج: <حاجة واحدة، أو «مفيش»>` },
      ]);
      text = cleanResult(r.text).slice(0, 800);
    } catch (e) { text = 'معلش، مش قادر أرد دلوقتي.'; }
    await project.post(projectId, { who: me.name, num: me.num, text, kind: 'talk' });
  }
  return project.get(projectId);
}

export async function discussOne(projectId, memberId, pieces = []) {
  const id = MEMBERS.includes(memberId) ? memberId : MEMBERS[0];
  const me = ID[id] || ID.instinct;
  const cur = await project.get(projectId);
  if (!cur) return null;
  const thread = (cur.msgs || []).slice(-8).map(m => `${m.who}: ${m.text}`).join('\n');
  const prev = [...(cur.msgs || [])].reverse().find(m => m.who !== me.name && m.kind !== 'split');
  const mine = (pieces || []).filter(x => x && x.by === id);
  const lane = mine.map(x => `${x.title}${x.file ? ' — ' + x.file : ''}`).join(' · ');
  // عضو مالوش بند في الطلب ده: مبيتكلمش من سياق الشات العام — بيقول إن مفيش بند ويسكت
  if (pieces && pieces.length && !mine.length) {
    const quiet = 'شغلي: مفيش بند ليّا في الطلب ده.\nمحتاج: مفيش.';
    const pv = [...(cur.msgs || [])].reverse().find(m => m.who !== me.name && m.kind !== 'split');
    await project.post(projectId, { who: me.name, num: me.num, text: quiet, kind: 'talk', replyTo: pv && pv.id !== undefined ? pv.id : null });
    return { who: me.name, text: quiet };
  }
  let text = '';
  try {
    const seat = seatFor(id);
    const r = await ask(seat || coordinator(), [
      { role: 'system', content: `${persona(id)} إنت في اجتماع شغل على المشروع ده. بتتكلم مصري طبيعي في 3 سطور قصيرة بالشكل المطلوب بالظبط. قواعد صارمة: ممنوع تبدأ بموافقة أو تأييد (زي «تمام» أو «كلامك مظبوط»)، ممنوع ترد على حد بالاسم، وممنوع تعيد أي فكرة قالها اللي قبلك — قول حاجة جديدة تخص شغلك إنت.` },
      { role: 'user', content: `المشروع: "${cur.task}"\n${lane ? 'بنودك إنت: ' + lane + '\n' : ''}اللي اتقال قبلك (متكررهوش):\n${thread}\n\nاكتب بالشكل ده بالظبط، كل سطر قصير:\nشغلي: <إيه اللي هتعمله في بندك إنت>\nقراري: <قرار واحد محدد بتاخده دلوقتي>\nمحتاج: <حاجة واحدة محتاجها، أو «مفيش»>` },
    ]);
    text = cleanResult(r.text).slice(0, 800);
  } catch (e) { text = 'معلش، مش قادر أرد دلوقتي.'; }
  const prevId = prev && prev.id !== undefined ? prev.id : null;
  await project.post(projectId, { who: me.name, num: me.num, text, kind: 'talk', replyTo: prevId });
  return { who: me.name, text };
}
