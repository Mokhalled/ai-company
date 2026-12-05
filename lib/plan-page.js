// خطة تطوير المنتج — صفحة مستقلة بتتفتح من الموقع، ومصدرها واحد مع ملف الـPDF
export function planPage() {
  const S = (t) => `<span class="st ${t === 'خلص' ? 'ok' : t === 'جزئي' ? 'mid' : 'todo'}">${t}</span>`;
  const rows = (items) => items.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${S(r[2])}</td></tr>`).join('');
  const stage = (n, title, when, items, note = '') => `
<section class="card">
<div class="head"><span class="num">${n}</span><h2>${title}</h2><span class="when">${when}</span></div>
${note ? `<p class="note">${note}</p>` : ''}
<table><thead><tr><th>البند</th><th>محتاج إيه (كله مجاني)</th><th>الحالة</th></tr></thead><tbody>${rows(items)}</tbody></table>
</section>`;

  return `<!doctype html>
<html lang="ar" dir="rtl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0f3d3e">
<title>خطة تطوير المنتج | شركة الذكاء الاصطناعي</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f6f7fb;color:#14202b;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;line-height:1.85;-webkit-text-size-adjust:100%}
main{max-width:820px;margin:0 auto;padding:20px 16px 70px}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px}
.top b{font-size:14px;color:#0f3d3e}
.top a{background:#fff;border:1px solid #dbe3e8;border-radius:11px;padding:7px 12px;color:#0f3d3e;text-decoration:none;font-weight:800;font-size:13px}
h1{font-size:23px;margin:0 0 6px}
.sub{color:#5b6b7a;font-size:14px;margin:0 0 16px}
.card{background:#fff;border:1px solid #e3e9ef;border-radius:16px;padding:16px;margin-bottom:14px}
.head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.num{width:30px;height:30px;border-radius:9px;background:#0f3d3e;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:14px}
h2{font-size:17px;margin:0}
.when{margin-inline-start:auto;font-size:12px;color:#64748b;background:#f1f5f9;border-radius:999px;padding:4px 10px}
table{width:100%;border-collapse:collapse;margin-top:6px}
th,td{text-align:right;padding:10px 8px;border-bottom:1px solid #eef2f6;font-size:13.5px;vertical-align:top}
th{font-size:12px;color:#64748b;font-weight:800;background:#fafcfe}
tr:last-child td{border-bottom:0}
.why{color:#5b6b7a;font-size:12.5px;margin-top:2px}
.st{display:inline-block;border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:800;white-space:nowrap}
.st.ok{background:#e7f6f0;color:#0f625a;border:1px solid #bfe4d8}
.st.mid{background:#fff7e6;color:#8a5a00;border:1px solid #f0dcb0}
.st.todo{background:#f1f5f9;color:#475569;border:1px solid #dde5ec}
.note{background:#f8fbfa;border:1px solid #d9ece7;border-radius:11px;padding:9px 11px;font-size:13px;color:#0f625a;margin:0 0 10px}
ul{margin:8px 0 0;padding-inline-start:18px}
li{font-size:13.5px;margin-bottom:4px}
.foot{font-size:12.5px;color:#64748b;text-align:center;margin-top:8px}
.warn{background:#fff8f1;border:1px solid #f3dcc4;border-radius:12px;padding:11px 13px;font-size:13px;color:#7a4a11}
</style></head>
<body><main>
<div class="top"><b>شركة الذكاء الاصطناعي</b><span><a href="/">المشاريع ←</a></span></div>

<h1>خطة تطوير المنتج</h1>
<p class="sub">خطة عملية مبنية على اللي شغال في الموقع النهاردة (٥ ديسمبر ٢٠٢٦)، مش على كلام نظري. كل بند فيها بأداة مجانية، ومن غير أي فلوس أو كارت في أي مرحلة.</p>

<section class="card">
<div class="head"><h2>اللي شغال دلوقتي فعلاً</h2></div>
<ul>
<li>المشاريع: مهمة → اجتماع للأعضاء → تقسيم بنود → كل عضو يسلّم صفحته وينشرها بنفسه على لينك شغال. المشروع مفتوح دايماً وجولات متتالية من غير ما يضيع شغل قديم.</li>
<li>الجروبات: جروب باسم أي موضوع، الثلاثة بيردوا عليه، كلام بس من غير مهام ولا نشر.</li>
<li>صفحة كل عضو: شغال على إيه دلوقتي، الكود اللي بيكتبه لحظة بلحظة، وآخر صورة أو لوجو عملها.</li>
<li>سحب موقع من لينك واحد، وإصلاح أي ملف متسجل وناقص على النت.</li>
<li>مشرف بيشتغل كل دقيقة: بيتابع البنود ويعيد توزيعها لو عضو اتأخر.</li>
<li>الحماية: كلمة سر على الموقع، والمواقع المسلّمة (/s/) مفتوحة لأي حد.</li>
</ul>
</section>

${stage(1, 'السرعة والموثوقية', 'أولوية أولى · ٣ لـ ٥ أيام', [
  ['مفاتيح موديلات مجانية إضافية', 'الردود حالياً بتاخد ٦٠–٩٠ ثانية لأننا على موديلات مجانية مشتركة. إضافة Groq وCerebras وMistral وGoogle AI Studio بتنزّل الرد لـ ٥–١٥ ثانية. التسجيل بإيميل بس، من غير كارت.', 'لسه'],
  ['إصلاح تلقائي لأي ملف ناقص', 'المسار موجود وبيشتغل بالطلب. الباقي إن المشرف يفحص كل مشروع كل دقيقة وينشر أي ملف متسجل وناقص لوحده.', 'جزئي'],
  ['مراقبة الأخطاء', 'Cloudflare Workers Logs مجاني، مع تنبيه على الإيميل لو الأخطاء زادت — نعرف المشكلة قبل ما تظهر في وش المستخدم.', 'لسه'],
  ['نسخة احتياطية يومية', 'قاعدة البيانات على Supabase (خطة مجانية). تصدير يومي تلقائي، عشان أي غلط ما يضيّعش شغل أسابيع.', 'لسه'],
  ['تنظيف الحسابات القديمة', 'إغلاق حساب Netlify القديم اللي مش مستخدم، عشان ما يفضلش حساب مفتوح من غير داعي.', 'مستني موافقة'],
], 'المرحلة دي مش بتحسّن الشكل، بتحسّن الإحساس: الرد ييجي بسرعة، والشغل ما يضيعش.' )}

${stage(2, 'تجربة الاستخدام اليومية', 'أسبوع', [
  ['إشعار على واتساب لما جولة تخلص', 'لما المشرف يخلص جولة أو عضو يرد في الجروب، رسالة واحدة على واتساب فيها اللينك. مجاني على نفس رقم الواتساب الحالي.', 'لسه'],
  ['بحث في كل الكلام', 'خانة بحث فوق الشات تدوّر في رسايل المشروع والجروب والكود اللي اتكتب.', 'لسه'],
  ['تصدير المشروع كملف', 'زرار ينزّل كل ملفات المشروع مضغوطة في ملف واحد، عشان تقدر تحتفظ بنسخة عندك أو تبعتها لمحمد.', 'لسه'],
  ['شكل أسرع على الموبايل', 'تقليل النداءات المتكررة وتحميل الشات على دفعات، عشان الصفحة تفتح أسرع على النت الضعيف.', 'جزئي'],
])}

${stage(3, 'قدرات جديدة', '٢ لـ ٣ أسابيع', [
  ['صور ولوجوهات من غير ما تقف', 'حصة الصور المجانية صغيرة (٣–٤ في اليوم). البديل: لو الحصة خلصت، الصفحة تتعمل بلوجو SVG مرسوم بالكود — مجاني ودايم وشكله نضيف.', 'لسه'],
  ['صوت عربي يقرأ الردود', 'محرك الصوت المدمج في المتصفح (Web Speech API) مجاني بالكامل، من غير أي خدمة مدفوعة. تسمع رأي العضو بدل ما تقراه.', 'لسه'],
  ['رفع ملفات من عندك', 'ترفع صورة أو PDF وتحدده لمشروع، والأعضاء يبنوا عليه.', 'جزئي'],
  ['تعديل الصفحة بجملة واحدة', '«غيّر العنوان» أو «ضيف قسم أسعار» من الشات، والصفحة تتعدل وتتنشر تاني — الأساس موجود في الجولات.', 'جزئي'],
  ['كلمة سر لكل عضو', 'كل عضو يدخل بحسابه بدل كلمة سر واحدة للكل.', 'لسه'],
])}

${stage(4, 'النمو (اختياري)', 'لما الشغل يستقر', [
  ['صفحات عربية للسيو', 'صفحات تعريفية بالعربي تظهر في جوجل، زي اللي عملناها لموقع تونيرو. مجانية بالكامل.', 'لسه'],
  ['إحصائيات مجانية', 'Cloudflare Web Analytics مجاني وخفيف، يقولك كام واحد فتح الموقع ومنين.', 'لسه'],
  ['دومين خاص باسمك', 'ده البند الوحيد اللي بفلوس في الخطة كلها: دومين بحوالي ١٠–١٥ دولار في السنة. اختياري تمامًا — من غيره اللينك بيفضل workers.dev ومجاني.', 'قرارك'],
])}

<section class="card">
<div class="head"><h2>محتاج منك ٣ حاجات بس</h2></div>
<ul>
<li>موافقتك على تسجيل مفاتيح الموديلات المجانية (إيميل وبس، من غير رقم ولا كارت). لو أي خدمة طلبت كارت، مش هنستخدمها وهقولك اسمها.</li>
<li>لينك موقعك اللي انت ومحمد عملتوه، عشان ننزّله ونشتغل عليه زي ما اتفقنا.</li>
<li>قرارك في الدومين: بفلوس (١٠–١٥ دولار/سنة) أو نكمل على اللينك المجاني.</li>
</ul>
<div class="warn" style="margin-top:10px">قاعدة ثابتة في كل مرحلة: مفيش أي خدمة مدفوعة، ومفيش كارت بنك، ومفيش رقم تليفون على أي موقع. أي حاجة تطلب ده بتتوقف وبتتبلغ لك بالاسم.</div>
</section>

<div class="foot">خطة تطوير المنتج · شركة الذكاء الاصطناعي · ٥ ديسمبر ٢٠٢٦</div>
</main></body></html>`;
}
