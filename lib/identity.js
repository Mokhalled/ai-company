// هوية ثابتة لكل واحد في الشركة: نفس الاسم والصورة والرقم في كل صفحة.
export const ID = {
  me: { id: 'me', name: 'محمد', num: '01', pic: '🧑🏽', photo: '/api/photo?id=me', role: 'صاحب الشغل', tools: ['قرار', 'توجيه'], takes: ['القرار', 'التوجيه', 'اختيار المشروع'], badge: 'صاحب القرار', perm: 'بيتكلم بنفسه · بيختار المشروع · بيوافق على النشر' },
  research: { id: 'research', name: 'سلمى', num: '94', pic: '👩🏽', role: 'البحث والأرقام', tools: ['بحث ويب', 'تحليل أرقام', 'تلخيص مصادر'], takes: ['بحث', 'أسعار', 'مقارنة منافسين', 'مصادر وأرقام'] },
  writing: { id: 'writing', name: 'ياسر', num: '87', pic: '👨🏽', role: 'الكتابة والمحتوى', tools: ['كتابة عربي', 'تحرير', 'عناوين'], takes: ['نصوص وإعلانات', 'عناوين', 'تحرير المحتوى'] },
  review: { id: 'review', name: 'أحمد', num: '61', pic: '👩🏽‍💼', role: 'المراجعة والتدقيق', tools: ['تدقيق لغوي', 'مراجعة أرقام', 'قائمة تحقق'], takes: ['تدقيق', 'مراجعة أرقام', 'جودة قبل التسليم'] },
  instinct: { id: 'instinct', name: 'إنستنكت', num: '00', pic: '🧠', role: 'رئيس اللجنة التنفيذية', tools: ['تنفيذ طويل', 'ملفات', 'صور'], takes: ['تنسيق الفريق', 'ملفات وتقارير', 'صور وتصميم', 'المهام الكبيرة'], badge: 'المدير', perm: 'بينفذ ويبني · بيشغّل الموديلات والأدوات · بيدير محمد وZylaro' },
  mohamed: { id: 'mohamed', name: 'محمد (شريك)', num: '12', pic: '👤', role: 'التنفيذ والملفات', tools: ['تنفيذ', 'ملفات'], takes: ['تنفيذ ميداني', 'رفع ملفات', 'مهام يدوية'], perm: 'بينفذ المهام · بيرفع ملفات · عنده صفحة خاصة' },
  zylaro: { id: 'zylaro', name: 'Zylaro', num: '13', pic: '🙂', photo: '/api/photo?id=zylaro', role: 'التنفيذ والمراجعة السريعة', tools: ['تنفيذ', 'ملفات'], takes: ['تنفيذ', 'مراجعة سريعة', 'مهام يدوية'], perm: 'بينفذ المهام · بيراجع بسرعة · عنده صفحة خاصة' },
  gemini: { id: 'gemini', name: 'جيمناي', num: '21', pic: '✨', role: 'التحليل والكود', tools: ['كود', 'تحليل بيانات', 'خطط'], takes: ['كود وبرمجة', 'تحليل بيانات', 'خطط ومنطق'], note: 'شغله في الطابور لحد ما مفتاح مجاني يتحط' },
};
// الفريق الأساسي بس: المدير، إنستنكت، محمد، Zylaro.
export const people = () => [ID.me, ID.instinct, ID.mohamed, ID.zylaro];
// الموديلات والأدوات مش أعضاء: بنروح لها وقت الحاجة.
export const TOOLS = [
  { name: 'موديل مجاني', note: 'للكتابة والتلخيص والتحليل لما نحتاجه' },
  { name: 'بحث ويب', note: 'ويكيبيديا ومحركات مجانية، بيرجع بمصدره' },
  { name: 'صور', note: 'توليد صور على Workers AI' },
  { name: 'ملفات', note: 'رفع وتنزيل ملفات المهام' },
];
export const person = (id) => ID[id] || ID.research;
// الصورة: لو العضو له صورة حقيقية بنعرضها، وإلا بنعرض الرمز بتاعه.
export const avatar = (p, px = 40) => {
  const q = p || {};
  if (q.photo) return `<img src="${q.photo}" alt="${q.name || ''}" style="width:${px}px;height:${px}px;border-radius:50%;object-fit:cover;flex:0 0 ${px}px">`;
  // من غير إيموجي: أول حرف من الاسم في دايرة، أوضح على الموبايل وبينطبع صح في أي متصفح.
  const letter = String(q.name || '؟').trim().slice(0, 1);
  return `<span style="width:${px}px;height:${px}px;border-radius:50%;background:#0f3d3e;color:#f5c05a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${Math.round(px * 0.45)}px;flex:0 0 ${px}px">${letter}</span>`;
};
export const byNum = (num) => Object.values(ID).find(x => x.num === String(num || '').trim()) || null;
export const numOf = (name) => {
  const p = Object.values(ID).find(x => x.name === String(name || '').trim());
  return p ? p.num : '';
};

// اسم صاحب الحساب (محمد) — بيتغيّر من غير ما نلمس باقي الأعضاء
export const setOwnerName = (n) => {
  const v = String(n || '').trim().slice(0, 40);
  if (v) ID.me.name = v;
  return ID.me.name;
};
