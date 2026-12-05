// هوية ثابتة لكل واحد في الشركة: نفس الاسم والصورة والرقم في كل صفحة.
export const ID = {
  me: { id: 'me', name: 'محمد', num: '01', pic: '🧑🏽', role: 'صاحب الشغل', tools: ['قرار', 'توجيه'] },
  research: { id: 'research', name: 'سلمى', num: '94', pic: '👩🏽', role: 'فريق البحث', tools: ['بحث ويب', 'تحليل أرقام', 'تلخيص مصادر'] },
  writing: { id: 'writing', name: 'ياسر', num: '87', pic: '👨🏽', role: 'فريق الكتابة', tools: ['كتابة عربي', 'تحرير', 'عناوين'] },
  review: { id: 'review', name: 'أحمد', num: '61', pic: '👩🏽‍💼', role: 'فريق المراجعة', tools: ['تدقيق لغوي', 'مراجعة أرقام', 'قائمة تحقق'] },
  instinct: { id: 'instinct', name: 'إنستنكت', num: '00', pic: '🧠', role: 'المدير', tools: ['تنفيذ طويل', 'ملفات', 'صور'] },
  mohamed: { id: 'mohamed', name: 'محمد', num: '12', pic: '👤', role: 'عضو فريق', tools: ['تنفيذ', 'ملفات'] },
  zylaro: { id: 'zylaro', name: 'Zylaro', num: '13', pic: '🙂', photo: '/api/photo?id=zylaro', role: 'عضو فريق', tools: ['تنفيذ', 'ملفات'] },
};
export const people = () => [ID.instinct, ID.me, ID.research, ID.writing, ID.review, ID.mohamed, ID.zylaro];
export const person = (id) => ID[id] || ID.research;
// الصورة: لو العضو له صورة حقيقية بنعرضها، وإلا بنعرض الرمز بتاعه.
export const avatar = (p, px = 40) => {
  const q = p || {};
  if (q.photo) return `<img src="${q.photo}" alt="${q.name || ''}" style="width:${px}px;height:${px}px;border-radius:50%;object-fit:cover;flex:0 0 ${px}px">`;
  return `<span style="font-size:${Math.round(px * 0.62)}px;line-height:1">${q.pic || '🙂'}</span>`;
};
export const byNum = (num) => Object.values(ID).find(x => x.num === String(num || '').trim()) || null;
export const numOf = (name) => {
  const p = Object.values(ID).find(x => x.name === String(name || '').trim());
  return p ? p.num : '';
};
