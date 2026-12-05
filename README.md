# AI Company

A tiny "AI company" you can hand a task to. Models hold a short meeting, say what each is
strongest at, the coordinator splits the work, each model does its part, a different model
reviews each part, and the coordinator merges everything into one final result plus a summary.
The page shows the whole conversation.

Zero dependencies. Node 18+ only, no `npm install`.

## Run it

```bash
cp .env.example .env      # then put one free API key in it
node server.js            # http://localhost:3000
```

With no key it runs a fake 3-model "demo" team so you can see the whole flow.

## Free keys (no card, any one is enough)

| Provider | Where | Env var |
| --- | --- | --- |
| Gemini | aistudio.google.com | `GEMINI_API_KEY` |
| Groq (Llama) | console.groq.com | `GROQ_API_KEY` |
| Cerebras (Llama) | cloud.cerebras.ai | `CEREBRAS_API_KEY` |
| OpenRouter (`:free` models) | openrouter.ai | `OPENROUTER_API_KEY` |

One key runs the pipeline. Two or more makes the meeting and the review genuinely
multi-model, and gives a real fallback when one provider hits its daily cap.

When a provider returns 429/402/403 it is marked exhausted for the day and the call falls over
to the next provider. A transient 5xx or network error gets one retry before the failover.

## Model names

Free-tier model names get retired. The app checks nothing at startup, so if every run fails
with a 404, the name is gone. Current known-good values (December 2026):

- `GEMINI_MODEL=gemini-3.5-flash-lite` (`gemini-2.0-flash` and `gemini-2.5-flash` are retired)
- `GROQ_MODEL=llama-3.3-70b-versatile`
- `CEREBRAS_MODEL=llama-3.3-70b`
- `OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free`

To list what a Gemini key can actually use:

```bash
curl -s "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY" | jq -r '.models[].name'
```

## Deploy on Netlify (free, no card, no phone)

`netlify.toml` plus `netlify/functions/*.mjs` run the same `lib/` code as Netlify Functions.

1. Push this folder to a repo.
2. Netlify -> Add new site -> Import an existing project -> GitHub -> pick the repo.
3. Build command: empty. Publish directory: `.`. Functions directory is set in `netlify.toml`.
4. Site configuration -> Environment variables -> `APP_PASSWORD`, `DAILY_RUN_CAP`, `GEMINI_API_KEY`,
   `GEMINI_MODEL` (and any other provider keys), then redeploy.

## Deploy on Vercel (free, no card)

Vercel deploys from a Git repo, so the code has to be in GitHub first.

1. Push this folder to a repo. `.env` is gitignored - never commit it.
2. Vercel dashboard -> Add New -> Project -> import the repo.
3. Framework preset: Other. Build command: leave empty. Output: leave empty.
4. Settings -> Environment Variables -> add `APP_PASSWORD`, `DAILY_RUN_CAP`, `GEMINI_API_KEY`,
   `GEMINI_MODEL` (and any other provider keys).
5. Deploy. `vercel.json` routes `/` to the app function and raises the run timeout to 120s.

The app is serverless here: `api/login.js`, `api/app.js` and `api/run.js` are functions, and the
shared logic lives in `lib/`. A task runs synchronously inside one request (the page posts and
waits), so a long task can hit the 120s function limit. Nothing is kept in memory between
requests, which is why the daily count rides in a signed cookie.

## Before you make it public

Put the password gate and the daily cap on before sharing the URL - otherwise anyone with the
link can spend the free quota.

## API

- `GET /api/status` - demo mode? which providers are configured, which are exhausted today
- `POST /api/login` `{"password":"..."}` (or a form post) -> 303 + signed cookie
- `POST /api/run` `{"task":"..."}` -> `{coordinator, team, events, parts, reviews, result}`
- `GET /` - the app page (redirects to `/api/login` without a cookie)

`/api/run` needs the gate cookie, answers 429 once the day's cap is spent, and returns the whole
run in one response.

## Gate and daily cap

Set these two before the app is public:

- `APP_PASSWORD` - visitors get a one-field sign-in page and a signed cookie. Leave it unset
  and the app is open (local dev only).
- `DAILY_RUN_CAP` - how many tasks the whole app may run per UTC day (default 30). After that
  `/api/run` answers 429 until midnight UTC.

The gate is one shared password, not per-user accounts. It keeps strangers from spending the
free quota; it is not a substitute for real auth.
