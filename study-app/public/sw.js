/* Service worker: قشرة التطبيق + كل تسجيل وPDF و تقرير أول ما يفتح */
const SHELL = 'mz-shell-v5';
const APP_FILES = ['/app.js', '/subjects.js', '/app.css', '/offline.js'];
const MEDIA = 'mz-media-v1';
const SHELL_URLS = [
  '/',
  '/app.css',
  '/app.js',
  '/subjects.js',
  '/offline.js',
  '/logo.png',
  '/pdfjs/pdf.min.js',
  '/pdfjs/pdf.worker.min.js',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL)
      .then(function (c) { return c.addAll(SHELL_URLS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL && k !== MEDIA) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isMedia(path) {
  return path.indexOf('/audio/') === 0 || path.indexOf('/audio-mp3/') === 0 || path.indexOf('/books/') === 0 || path.indexOf('/reports/') === 0;
}

async function fromCache(req, hit) {
  const blob = await hit.blob();
  const size = blob.size;
  const type = hit.headers.get('content-type') || 'application/octet-stream';
  const range = req.headers.get('range');
  if (!range) {
    return new Response(blob, {
      status: 200,
      headers: { 'content-type': type, 'content-length': String(size), 'accept-ranges': 'bytes' }
    });
  }
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
  if (!isFinite(start) || start < 0) start = 0;
  if (!isFinite(end) || end >= size) end = size - 1;
  if (start > end) start = 0;
  const chunk = blob.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'content-type': type,
      'content-range': 'bytes ' + start + '-' + end + '/' + size,
      'content-length': String(chunk.size),
      'accept-ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // التسجيلات والكتب والتقارير: من الكاش الأول
  if (isMedia(url.pathname)) {
    e.respondWith((async function () {
      // الكاش أولاً، ولو أي حاجة في الكاش فشلت بنكمّل من الشبكة عادي
      try {
        const c = await caches.open(MEDIA);
        const hit = await c.match(url.pathname);
        if (hit) return await fromCache(req, hit);
      } catch (err) {}
      const res = await fetch(req);
      try {
        if (res && res.status === 200 && !req.headers.get('range')) {
          const c2 = await caches.open(MEDIA);
          c2.put(url.pathname, res.clone()).catch(function () {});
        }
      } catch (err) {}
      return res;
    })());
    return;
  }

  // قشرة التطبيق: بتفتح من الكاش وبتتحدث في الخلفية
  e.respondWith((async function () {
    const c = await caches.open(SHELL);
    const hit = await c.match(url.pathname === '/' ? '/' : req);
    if (req.mode === 'navigate') {
      if (hit) {
        fetch(req).then(function (res) { if (res && res.ok) c.put('/', res.clone()); }).catch(function () {});
        return hit;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) { try { await c.put('/', res.clone()); } catch (err) {} }
        return res;
      } catch (err) {
        return hit || new Response('مفيش نت', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
    }
    // ملفات التطبيق الأساسية: من الشبكة الأول عشان أي تحديث يبان على طول، والكاش احتياطي
    if (APP_FILES.indexOf(url.pathname) >= 0) {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) { try { await c.put(req, fresh.clone()); } catch (err) {} }
        return fresh;
      } catch (err) {
        if (hit) return hit;
        throw err;
      }
    }
    if (hit) {
      fetch(req).then(function (res) { if (res && res.ok) c.put(req, res.clone()); }).catch(function () {});
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) { try { await c.put(req, res.clone()); } catch (err) {} }
      return res;
    } catch (err) {
      return new Response('', { status: 504 });
    }
  })());
});
