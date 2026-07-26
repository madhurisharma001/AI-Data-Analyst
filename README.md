# AI Data Analyst

A CSV data analysis web app: dataset preview, summaries, statistics, missing-value
detection, trend analysis, charts, and AI-powered insights / Q&A / recommendations
via the Groq API.

All CSV parsing and number-crunching happens client-side in the browser
(nothing is uploaded anywhere). Only the AI features (Insights, Recommendations,
Q&A) send a small JSON *summary* of your data — column stats, types, and up to
8 sample rows — to the AI through your own backend.

## Project structure

```
ai-data-analyst/
├── server.js          # Express backend — proxies AI requests to Groq
├── package.json
├── .env.example        # copy to .env and add your API key
├── Dockerfile
├── docker-compose.yml
└── public/
    └── index.html      # the entire frontend (HTML/CSS/JS, no build step)
```

## 1. Prerequisites

- Node.js 20 or later
- A Groq API key — get one at https://console.groq.com/keys

## 2. Local setup

```bash
cd ai-data-analyst
npm install
cp .env.example .env
```

Open `.env` and paste in your key:

```
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxx
```

## 3. Run locally

```bash
npm start
```

Then open **http://localhost:3000** in your browser.

## 4. Docker

### Quick start

```bash
# Build and run with Docker Compose
GROQ_API_KEY=gsk_your_key docker compose up --build
```

Or set your key in a `.env` file and run:

```bash
cp .env.example .env   # fill in GROQ_API_KEY
docker compose up --build
```

Then open **http://localhost:3000**.

### Build image only

```bash
docker build -t ai-data-analyst .
docker run -p 3000:3000 -e GROQ_API_KEY=gsk_your_key ai-data-analyst
```

## How it works

- **Frontend** (`public/index.html`) — a single-file app that parses the CSV
  with PapaParse, computes stats/missing-values/correlations in JS, and draws
  charts with Chart.js. For the AI tabs it calls `POST /api/gemini` on your
  own backend.
- **Backend** (`server.js`) — a small Express server with one real endpoint,
  `POST /api/gemini`, which takes `{ system, prompt, max_tokens }`, forwards it
  to the Groq API using your server-side key, and returns `{ text }`. Your key
  never reaches the browser. It also serves the `public/` folder as static files
  and applies a basic per-IP rate limit (default 30 requests/min, configurable
  via `RATE_LIMIT_PER_MIN` in `.env`).

## Configuration

All optional (except `GROQ_API_KEY`), set in `.env` or as environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `GROQ_API_KEY` | — | **required** — your Groq API key |
| `MODEL` | `llama-3.3-70b-versatile` | Groq model used for insights/recommendations/Q&A |
| `PORT` | `3000` | server port |
| `RATE_LIMIT_PER_MIN` | `30` | max `/api/gemini` requests per IP per minute |

## Deploying

- Never commit `.env` (it's in `.gitignore`).
- On any host, set `GROQ_API_KEY` as a platform environment variable instead of a `.env` file.
- `server.js` has no other filesystem dependencies, so it deploys as-is to any Node host — just run `npm install && npm start` with the env vars set.
- Consider adding authentication in front of `/api/gemini` if this will be publicly reachable, since every request consumes your API credits.
