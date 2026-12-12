# NotJustInMyHead

Turn a rambling or spoken description of your symptoms into a clear, doctor-ready one-page summary, with questions to ask, that you can edit and download as a PDF.

**Live demo:** https://not-just-in-my-head-one.vercel.app

**InnovateHER track:** Women's Health & Wellness.

## The problem

Many women leave appointments feeling unheard, or forget key details under time pressure. Symptoms are often dismissed or under-documented. NotJustInMyHead helps you walk in prepared, with a concise timeline and informed questions.

## Features

- Describe symptoms by typing or by voice (browser speech recognition, where supported).
- AI-generated summary: chief concern, symptom timeline (onset, duration, frequency, severity), key details, and 3 to 8 suggested questions for your doctor.
- Missing details are marked "not specified". The summary does not diagnose or recommend treatment.
- Edit every field, add or remove questions, or regenerate.
- Download a one-page PDF, generated in your browser.
- Emergency notice when urgent symptoms (for example chest pain) are detected.
- Accessible UI (labels, `aria-live` updates, keyboard support).

## How it works

1. You type or speak your symptoms.
2. The client validates the input and checks it for urgent symptoms.
3. The client sends `POST /api/summary` to the Express server.
4. The server applies a rate limit and input validation, then calls the LLM with a strict prompt. The prompt allows only the facts you provided, forbids diagnosis, and asks for questions written from the patient to the doctor. The server validates the returned JSON with the shared zod schema.
5. The client shows an editable summary. The PDF is built in the browser.

## Tech stack

TypeScript monorepo (`shared/`, `server/`, `web/`): React + Vite frontend, Node + Express backend, zod schema shared by both sides, jsPDF for PDFs, esbuild for the serverless bundle, any OpenAI-compatible LLM API (Groq in the live demo), and vitest + fast-check + Testing Library + jest-axe for tests.

## Setup

Requires Node 20+ (the server uses `tsx --env-file`).

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
```

On Windows PowerShell, if script execution is blocked, use `npm.cmd` instead of `npm`.

Edit `.env` (the live demo uses Groq):

```
LLM_API_KEY=your-key
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=openai/gpt-oss-120b
```

Any OpenAI-compatible provider works. For OpenAI, use `LLM_BASE_URL=https://api.openai.com/v1` and `LLM_MODEL=gpt-4o-mini`.

Run the server and the web app in two terminals:

```bash
npm run dev:server   # http://localhost:3001
npm run dev:web      # http://localhost:5173, proxies /api to the server
```

Scripts:

- `npm test`: run the tests (vitest).
- `npm run typecheck`: type-check all packages (`tsc -b`).
- `npm run build`: bundle the API function with esbuild (`build:api`, writes `server/bundle/handler.cjs`), then build the web app into the root `dist/`.

## Deployment (HTTPS)

Both options are served over HTTPS by the hosting platform.

**Option A: Vercel, single project.**

1. Import the repo into Vercel.
2. Set Root Directory to the repository root, not `web`.
3. Leave the build and output overrides off. `vercel.json` sets `installCommand` to `npm install --include=dev`, `buildCommand` to `npm run build`, and `outputDirectory` to `dist`.
4. Set `LLM_API_KEY`, `LLM_BASE_URL` and `LLM_MODEL` as environment variables.
5. Deploy. `api/summary.ts` loads the pre-built CommonJS bundle (`server/bundle/handler.cjs`) and serves it as the serverless function.

The rate limiter keeps its counts in memory, so on serverless it applies per function instance only.

**Option B: separate hosts.** Deploy the server (`npm run start -w server`, with the same env vars) to Render or Railway. Deploy `web` to Vercel or similar with `VITE_API_BASE=https://your-server-host` set at build time. Leave `VITE_API_BASE` unset for local dev and Option A.

## Project structure

- `api/`: Vercel serverless entry (`summary.ts`) that loads the bundled Express app.
- `scripts/`: build scripts (`build-api.mjs` bundles the API with esbuild).
- `server/`: Express app, rate limiter, LLM client, prompt and logger.
- `shared/`: zod summary schema and input limits used by server and web.
- `web/`: React + Vite frontend, including validation, urgent-symptom check, speech input and PDF export.
- `.kiro/specs/`: spec documents (requirements, design, tasks) used to build the project with Kiro.

## Privacy

- No database. Nothing you enter is stored on the server.
- The server logs only method, path, status and duration, never request content.
- The PDF is built in your browser.
- The description is sent to the configured LLM provider to produce the summary, so review that provider's data policy.
- The API key stays on the server and is never returned in responses.

## Challenges

- Keeping AI output structured and safe: the server validates every response against the zod schema, missing values become "not specified", and the prompt forbids diagnosis.
- Getting the suggested questions phrased from the patient to the doctor, not the other way around. The prompt includes right and wrong examples.
- Privacy with no storage: the server keeps nothing and logs no request content, and the PDF is generated in the browser.
- Serverless bundling on Vercel: mixing ESM, workspace packages and TypeScript in a function failed at runtime, so the API is pre-bundled into one CommonJS file with esbuild.

## Future improvements

- Multilingual support.
- Symptom tracking over time, with local-only storage.
- Sharing a summary with a clinician.
- An offline/PWA version.
- More property-based tests.
- A shared rate-limit store for serverless.

## Disclaimer

NotJustInMyHead is not medical advice and does not diagnose or treat any condition. It organizes information you provide. In an emergency, call your local emergency number.

## Acknowledgments

React, Vite, Express, zod, jsPDF, esbuild, tsx, vitest, fast-check, Testing Library, jest-axe, Groq, and the Web Speech API. Built with AI assistance from Kiro (specs, code and tests), and summaries are generated by a third-party LLM.
