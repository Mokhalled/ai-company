# AI Company

A tiny "AI company" you can hand a task to. Models hold a short meeting, say what each is
strongest at, the coordinator splits the work, each model does its part, a different model
reviews each part, and the coordinator merges everything into one final result plus a summary.
The page shows the whole conversation live.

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

## Deploy on Render (free, no card)

Render deploys from a Git repo, so the code has to be in GitHub/GitLab/Bitbucket first.

1. Push this folder to a repo. `.env` is gitignored - never commit it.
2. Render dashboard -> New -> Web Service -> pick the repo.
3. Language: Node. Build command: leave empty. Start command: `node server.js`.
4. Instance type: Free.
5. Environment -> add `GEMINI_API_KEY` (and any other provider keys) plus `GEMINI_MODEL`.
6. Deploy. Free instances spin down after 15 minutes idle and take about a minute to wake.

`render.yaml` in this folder can do steps 3-5 automatically if you deploy it as a Blueprint.

## Before you make it public

There is no login and no rate limit. Anyone with the URL can submit tasks and spend your free
quota. Put a password gate and a per-day run cap in front of it first.

## API

- `GET /api/status` - demo mode? which providers are configured, which are exhausted today
- `POST /api/run` `{"task":"..."}` -> `{id}`
- `GET /api/job/<id>` -> status, stage, events, parts, reviews, result

Jobs live in memory only; they are gone when the process restarts.

## Gate and daily cap

Set these two before the app is public:

- `APP_PASSWORD` - visitors get a one-field sign-in page and a signed cookie. Leave it unset
  and the app is open (local dev only).
- `DAILY_RUN_CAP` - how many tasks the whole app may run per UTC day (default 30). After that
  `/api/run` answers 429 until midnight UTC.

The gate is one shared password, not per-user accounts. It keeps strangers from spending the
free quota; it is not a substitute for real auth.
