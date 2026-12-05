// سلسلة مزودي النماذج المجانية — إعداد فقط، مش كود.
// إضافة مزود جديد: سطر في CONFIG تحت (مع اسم متغير المفتاح والموديلات)،
// أو سطر JSON في PROVIDERS_JSON من غير أي تعديل في الكود.
// ترتيب المحاولة = ترتيب القائمة، ويقدر يتغيّر بـ PROVIDER_ORDER="groq,gemini,...".
import { envv } from './envs.js';

const CONFIG = [
  {
    id: 'gemini', name: 'Gemini', envKey: 'GEMINI_API_KEY',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    modelEnv: 'GEMINI_MODEL', models: ['gemini-3.5-flash-lite'],
  },
  {
    // مقعد البحث والاقتراح: عيلة GPT المجانية على OpenRouter، قبل أي مزود تاني.
    id: 'gpt', name: 'GPT-OSS Free', envKey: 'OPENROUTER_API_KEY',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    models: ['openai/gpt-oss-120b:free', 'openai/gpt-oss-20b:free', 'openai/gpt-oss-120b'],
  },
  {
    // GitHub Models: موديلات مجانية على نفس حساب جيت هاب بتاعنا، من غير كارت.
    id: 'github', name: 'GitHub Models', envKey: 'GITHUB_TOKEN',
    url: 'https://models.github.ai/inference/chat/completions',
    models: ['openai/gpt-4o-mini', 'openai/gpt-4o', 'meta/Llama-3.3-70B-Instruct'],
  },
  {
    id: 'groq', name: 'Groq Llama', envKey: 'GROQ_API_KEY',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    modelEnv: 'GROQ_MODEL', models: ['llama-3.3-70b-versatile'],
  },
  {
    id: 'cerebras', name: 'Cerebras Llama', envKey: 'CEREBRAS_API_KEY',
    url: 'https://api.cerebras.ai/v1/chat/completions',
    modelEnv: 'CEREBRAS_MODEL', models: ['llama-3.3-70b'],
  },
  {
    // OpenRouter: عدة موديلات مجانية، كل واحد بيتجرب لو اللي قبله اتقفل
    id: 'openrouter', name: 'OpenRouter Free', envKey: 'OPENROUTER_API_KEY',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    modelsEnv: 'OPENROUTER_MODELS',
    models: ['nvidia/nemotron-3-ultra-550b-a55b:free', 'particle-ai/particle-1:free', '~recursive/flint-latest:free'],
  },
  {
    // Requesty: 200 طلب في اليوم، وبطيق لأن الموديل بيفكر قبل ما يجاوب، فمتأخر في الترتيب.
    id: 'requesty', name: 'Requesty', envKey: 'REQUESTY_API_KEY',
    url: 'https://router.requesty.ai/v1/chat/completions',
    modelsEnv: 'REQUESTY_MODELS', models: ['google/gemma-4-31b-it'],
  },
  {
    // Cohere: أحسن عربي في المجاني، بس 1000 نداء في الشهر، فآخر حل.
    id: 'cohere', name: 'Cohere', envKey: 'COHERE_API_KEY',
    url: 'https://api.cohere.ai/compatibility/v1/chat/completions',
    modelEnv: 'COHERE_MODEL', models: ['command-a-03-2025'],
  },
];

const list = (s) => String(s || '').split(',').map(x => x.trim()).filter(Boolean);

function shape(p) {
  const key = String(envv(p.envKey, '') || '').trim();
  const envList = p.modelsEnv ? list(envv(p.modelsEnv, '')) : [];
  const one = p.modelEnv ? String(envv(p.modelEnv, '') || '').trim() : '';
  const models = envList.length ? envList : (one ? [one, ...(p.models || []).filter(m => m !== one)] : (p.models || []));
  return { id: p.id, name: p.name || p.id, key, url: p.url, model: models[0], models };
}

function extra() {
  try {
    const raw = String(envv('PROVIDERS_JSON', '') || '').trim();
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function ordered(arr) {
  const order = list(envv('PROVIDER_ORDER', ''));
  if (!order.length) return arr;
  const byId = new Map(arr.map(p => [p.id, p]));
  const out = order.map(id => byId.get(id)).filter(Boolean);
  for (const p of arr) if (!out.includes(p)) out.push(p);
  return out;
}

export const DEFS = ordered([...CONFIG, ...extra()].map(shape));
export const providerConfig = () => DEFS.map(p => ({ id: p.id, name: p.name, envKey: p.envKey, models: p.models }));
