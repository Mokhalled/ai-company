// Voice on the site, free: the browser's own Web Speech API. No key, no service.
// Listen in Egyptian Arabic (ar-EG) and speak with the best Arabic voice the device has.
export const VOICE_CSS = `
.row{display:flex;gap:10px;align-items:center;margin-top:12px}
.row h2{margin:0;flex:1}
.mic{background:#eef2ff;color:#1e3a8a;flex:0 0 auto}
.mic.on{background:#2563eb;color:#fff}
.spk{background:#f1f5f9;color:#1e3a8a;font-size:.85rem;padding:6px 10px;font-weight:500}
`;

export const VOICE_JS = `
var VI = (function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var synth = window.speechSynthesis;
  var voices = [];
  var watchers = [];
  function load() {
    voices = synth ? synth.getVoices() : [];
    watchers.forEach(function (f) { try { f(); } catch (e) {} });
  }
  load();
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', load);
  function arabic() {
    var ar = (voices || []).filter(function (v) { return /^ar/i.test(v.lang || ''); });
    if (!ar.length) return null;
    return ar.filter(function (v) { return /ar[-_]eg/i.test(v.lang); })[0] || ar[0];
  }
  return {
    canListen: !!SR,
    hasArabic: function () { return !!arabic(); },
    onVoices: function (f) { watchers.push(f); },
    listen: function (btn, onText, onState) {
      if (!SR) { onState('المتصفح لا يدعم الإدخال بالصوت. اكتب بدل الكتابة.'); return; }
      var rec = new SR();
      rec.lang = 'ar-EG';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      btn.classList.add('on');
      onState('جاري الاستماع... اتكلم الآن.');
      rec.onresult = function (e) {
        var t = e.results[0][0].transcript;
        btn.classList.remove('on');
        onState('');
        onText(t);
      };
      rec.onerror = function (e) {
        btn.classList.remove('on');
        onState(e.error === 'not-allowed' ? 'المتصفح لم يسمح بالميكروفون. اكتب بدل الكتابة.' : 'تعذر الإدخال بالصوت. اكتب بدل الكتابة.');
      };
      rec.onend = function () { btn.classList.remove('on'); };
      try { rec.start(); } catch (err) { btn.classList.remove('on'); onState('تعذر تشغيل الميكروفون. اكتب بدل الكتابة.'); }
    },
    speak: function (text, onState) {
      if (!synth) { if (onState) onState('المتصفح لا يدعم تشغيل الصوت.'); return; }
      var v = arabic();
      if (!v) { if (onState) onState('لا يوجد صوت عربي مثبت على هذا الجهاز. الكلام مكتوب كما هو.'); return; }
      synth.cancel();
      var u = new SpeechSynthesisUtterance(String(text || '').slice(0, 3000));
      u.voice = v;
      u.lang = v.lang;
      u.rate = 0.95;
      if (onState) onState('بيشتغل الصوت...');
      u.onend = function () { if (onState) onState(''); };
      synth.speak(u);
    }
  };
})();
`;
