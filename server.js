// server.js
// Backend for AI Data Analyst.
// Serves the static frontend and proxies AI requests to the Groq API,
// so the API key never has to live in browser-side JavaScript.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3000;

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const MODEL = process.env.MODEL || 'llama-3.3-70b-versatile';

const groq = new Groq({ apiKey: GROQ_API_KEY });

if (!GROQ_API_KEY) {
  console.error('\n[ai-data-analyst] Missing GROQ_API_KEY.\n');
}

app.use(cors());
app.use(express.json({ limit: '5mb' })); // dataset summaries + sample rows can be a few hundred KB
app.use(express.static(path.join(__dirname, 'public')));

// Simple in-memory rate limit: max N requests per minute per IP, to avoid
// accidentally burning through API credits (e.g. from a runaway retry loop).
const RATE_LIMIT = Number(process.env.RATE_LIMIT_PER_MIN || 30);
const hits = new Map(); // ip -> [timestamps]
function rateLimited(ip) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const arr = (hits.get(ip) || []).filter(t => t > windowStart);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > RATE_LIMIT;
}

app.post('/api/gemini', async (req, res) => {
  if (rateLimited(req.ip)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in a minute.' });
  }

  const { system, prompt, max_tokens } = req.body;

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: system || '' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.2,
      max_tokens: max_tokens || 1024
    });

    res.json({ text: completion.choices[0].message.content });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, model: MODEL, keyConfigured: Boolean(GROQ_API_KEY) });
});

// Fallback to index.html for any other route (single-page app)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Data Analyst running at http://localhost:${PORT}`);
  console.log(`Using model: ${MODEL}`);
  if (!GROQ_API_KEY) console.log('WARNING: GROQ_API_KEY not set — AI features will fail until you add it to .env');
});
