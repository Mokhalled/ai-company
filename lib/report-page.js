// The daily report page (RTL Arabic), served behind the gate. Data comes from the run log.
export const reportPage = () => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>التقرير اليومي للفريق</title>
<style>
  #nl-badge-frame{display:none!important}
  body{font-family:Tahoma,Arial,sans-serif;background:#f4f6f8;margin:0;color:#222}
  main{max-width:720px;margin:0 auto;padding:16px}
  h1{font-size:1.4rem;margin:8px 0 12px}
  .bar{display:flex;gap:8px;align-items:center;margin-bottom:14px}
  input[type=date]{padding:8px;border:1px solid #ccc;border-radius:6px;font:inherit}
  button{padding:8px 12px;border:0;border-radius:6px;background:#2563eb;color:#fff;font:inherit;cursor:pointer}
  ul{list-style:none;padding:0;margin:0}
  li{background:#fff;border-radius:8px;padding:10px 12px;margin-bottom:8px;box-shadow:0 1px 2px #0001;display:flex;gap:10px;align-items:baseline}
  .time{color:#666;font-size:.85rem;min-width:48px;direction:ltr}
  .who{background:#e0e7ff;color:#1e3a8a;border-radius:12px;padding:1px 10px;font-size:.85rem;white-space:nowrap}
  .empty{color:#777;text-align:center;padding:24px}
  #sum{color:#555;margin-bottom:8px;font-size:.9rem}
</style>
</head>
<body>
<main>
  <h1>التقرير اليومي للفريق</h1>
  <div class="bar">
    <label for="d">اليوم:</label>
    <input type="date" id="d">
    <button id="today">اليوم الحالي</button>
  </div>
  <div id="sum"></div>
  <ul id="list"></ul>
</main>
<script>
/* ===== استبدل هذه المصفوفة ببياناتك =====
   كل عنصر: date (YYYY-MM-DD) و time (HH:MM) و who (اسم النموذج أو المنسق) و text (سطر واحد)
   يمكنك أيضا تحميلها من ملف: ضع REPORT_URL = "report.json" */
const REPORT_URL = "/api/report-data";
let REPORT = [];
const $ = id => document.getElementById(id);
function render(){
  const day = $("d").value, ul = $("list");
  ul.innerHTML = "";
  const items = REPORT.filter(r => r.date === day).sort((a,b) => (a.time||"").localeCompare(b.time||""));
  $("sum").textContent = items.length ? "عدد البنود: " + items.length : "";
  if(!items.length){ ul.innerHTML = '<li class="empty" style="display:block">لا توجد بنود في هذا اليوم</li>'; return; }
  for(const r of items){
    const li = document.createElement("li");
    for(const [cls,val] of [["time",r.time||""],["who",r.who||""],["",r.text||""]]){
      const s = document.createElement("span"); if(cls) s.className = cls;
      s.textContent = val; li.appendChild(s);   // textContent: آمن
    }
    ul.appendChild(li);
  }
}
function today(){ const n=new Date(); return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0"); }
async function init(){
  if(REPORT_URL){ try{ REPORT = await (await fetch(REPORT_URL)).json(); }catch(e){ console.error(e); } }
  const dates = REPORT.map(r=>r.date).sort();
  $("d").value = dates.includes(today()) ? today() : (dates[dates.length-1] || today());
  $("d").onchange = render;
  $("today").onclick = () => { $("d").value = today(); render(); };
  render();
}
init();
</script>
</body>
</html>
`;
