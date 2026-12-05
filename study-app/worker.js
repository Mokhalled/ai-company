// بروكسي الوسائط: التسجيلات والكتب والتقارير بتتقدّم من موقع محمد نفسه، مش منسوخة عندنا.
const ORIGIN = 'https://mudhakra-study.pages.dev';
const VERSION = 'mirror-offline-2';
const MEDIA_RE = /^\/(audio|audio-mp3|books|reports)\/[A-Za-z0-9._\/-]+\.(ogg|mp3|m4a|opus|pdf|png|jpe?g|webp)$/;

async function proxy(request, pathname) {
  const upstreamUrl = ORIGIN + pathname;
  const headers = new Headers();
  const range = request.headers.get('range');
  if (range) headers.set('range', range);
  const ifNone = request.headers.get('if-none-match');
  if (ifNone) headers.set('if-none-match', ifNone);

  const upstream = await fetch(upstreamUrl, {
    method: request.method === 'HEAD' ? 'HEAD' : 'GET',
    headers,
    cf: { cacheEverything: true, cacheTtl: 604800 },
  });

  const out = new Headers();
  out.set('content-type', upstream.headers.get('content-type') || 'application/octet-stream');
  for (const h of ['content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  if (!out.get('accept-ranges')) out.set('accept-ranges', 'bytes');
  out.set('cache-control', 'public, max-age=604800');
  out.set('access-control-allow-origin', '*');
  return new Response(request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: out });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === '/health') {
      return new Response(JSON.stringify({ ok: true, app: 'mudhakra', version: VERSION, offline: true }), {
        headers: { 'content-type': 'application/json' },
      });
    }

    if (MEDIA_RE.test(p) && !p.includes('..')) return proxy(request, p);

    return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};
