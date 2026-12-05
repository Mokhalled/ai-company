// Reads configuration the same way on Netlify (process.env) and on Cloudflare
// Workers (bindings handed to the worker). The worker sets globalThis.__ENV
// before importing the rest of the code, so module-level reads still work.
export const envv = (key, fallback = '') => {
  const cf = globalThis.__ENV;
  if (cf && Object.prototype.hasOwnProperty.call(cf, key) && cf[key] != null) return cf[key];
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key] != null) return process.env[key];
  } catch {}
  return fallback;
};
