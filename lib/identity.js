// هوية ثابتة لكل واحد في الشركة: نفس الاسم والصورة والرقم في كل صفحة.
export const ID = {
  me: { id: 'me', name: 'محمد', num: '01', pic: '🧑🏽', role: 'صاحب الشغل', tools: ['قرار', 'توجيه'] },
  research: { id: 'research', name: 'سلمى', num: '94', pic: '👩🏽', role: 'فريق البحث', tools: ['بحث ويب', 'تحليل أرقام', 'تلخيص مصادر'] },
  writing: { id: 'writing', name: 'ياسر', num: '87', pic: '👨🏽', role: 'فريق الكتابة', tools: ['كتابة عربي', 'تحرير', 'عناوين'] },
  review: { id: 'review', name: 'أحمد', num: '61', pic: '👩🏽‍💼', role: 'فريق المراجعة', tools: ['تدقيق لغوي', 'مراجعة أرقام', 'قائمة تحقق'] },
  instinct: { id: 'instinct', name: 'إنستنكت', num: '00', pic: '🧠', role: 'بتاخد الشغل التقيل', tools: ['تنفيذ طويل', 'ملفات', 'صور'] },
};
export const people = () => [ID.me, ID.research, ID.writing, ID.review, ID.instinct];
export const person = (id) => ID[id] || ID.research;
export const numOf = (name) => {
  const p = Object.values(ID).find(x => x.name === String(name || '').trim());
  return p ? p.num : '';
};
