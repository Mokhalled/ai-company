/* طبقة العمل بدون نت — الإضافة الوحيدة على تطبيق محمد */
(function () {
  var CACHE = 'mz-media-v1';

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
  }
  if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }

  var bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:999;display:none;background:#7c2d12;color:#fff;font:800 12px/1.8 system-ui,Tahoma,sans-serif;text-align:center;padding:6px 10px';
  bar.textContent = 'مفيش نت دلوقتي — التطبيق شغال من المحفوظ على الجهاز';
  document.body.appendChild(bar);
  function net() { bar.style.display = navigator.onLine ? 'none' : 'block'; }
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  net();

  var toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:54px;z-index:1000;background:#0f3d3e;color:#fff;font:800 12.5px/1.8 system-ui,Tahoma,sans-serif;padding:7px 14px;border-radius:999px;opacity:0;transition:opacity .25s;pointer-events:none';
  document.body.appendChild(toast);
  var tt = null;
  function say(msg) {
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(tt);
    tt = setTimeout(function () { toast.style.opacity = '0'; }, 2400);
  }

  function full(url) { try { return new URL(url, location.href).href; } catch (e) { return url; } }

  function isCached(url) {
    if (!('caches' in window)) return Promise.resolve(false);
    return caches.open(CACHE).then(function (c) { return c.match(full(url)); })
      .then(function (r) { return !!r; }).catch(function () { return false; });
  }

  function save(url) {
    if (!('caches' in window) || !navigator.onLine) return Promise.resolve(false);
    var u = full(url);
    return caches.open(CACHE).then(function (c) {
      return c.match(u).then(function (hit) {
        if (hit) return true;
        return fetch(u, { cache: 'no-store' }).then(function (res) {
          if (!res || !res.ok) return false;
          return c.put(u, res.clone()).then(function () { return true; });
        });
      });
    }).catch(function () { return false; });
  }

  function badge(text, on) {
    var box = document.getElementById('audiobox');
    if (!box) return;
    var b = document.getElementById('offbadge');
    if (!b) {
      b = document.createElement('div');
      b.id = 'offbadge';
      b.className = 'small';
      b.style.cssText = 'margin-top:2px;font-weight:800;color:#0f625a';
      box.appendChild(b);
    }
    b.textContent = text || '';
    b.style.display = (on === false) ? 'none' : 'block';
  }

  var aud = document.getElementById('aud');
  var busy = false;
  function onSrc() {
    var src = aud && aud.getAttribute('src');
    if (!src) return;
    isCached(src).then(function (yes) {
      if (yes) { badge('متاح بدون نت ✓', true); return; }
      if (!navigator.onLine) { badge('', false); return; }
      badge('بيتحفظ للعمل بدون نت…', true);
      if (busy) return;
      busy = true;
      save(src).then(function (ok) {
        busy = false;
        if (ok) { badge('متاح بدون نت ✓', true); say('اتحفظ للعمل بدون نت ✓'); }
        else { badge('', false); }
      });
    });
  }
  if (aud) {
    new MutationObserver(onSrc).observe(aud, { attributes: true, attributeFilter: ['src'] });
    if (aud.getAttribute('src')) onSrc();
  }

  // صفحة PDF بتتحمّل مرة واحدة كاملة، والـ service worker بيحفظها لوحده
})();
