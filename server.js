import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Default model per provider. Update any of these as the providers release
// new versions — nothing else in this file needs to change.
const MODELS = {
  claude: 'claude-sonnet-5-5',
  gpt: 'gpt-6.2-sol',
  grok: 'grok-4.7',
  gemini: 'gemini-3.8-flash',
};

app.post('/api/chat', async (req, res) => {
  const { provider, messages } = req.body || {};
  if (!MODELS[provider]) {
    return res.status(400).json({ error: 'Unknown or missing provider.' });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages must be a non-empty array.' });
  }

  try {
    let reply;
    if (provider === 'claude') reply = await callClaude(messages);
    else if (provider === 'gpt') reply = await callOpenAI(messages);
    else if (provider === 'grok') reply = await callGrok(messages);
    else reply = await callGemini(messages);
    res.json({ reply });
  } catch (err) {
    console.error(`[${provider}] request failed:`, err.message);
    res.status(502).json({ error: err.message || 'Upstream request failed.' });
  }
});

async function callClaude(messages) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set on the server.');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODELS.claude, max_tokens: 1024, messages }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || 'Claude API error.');
  return (data.content || []).map(b => b.text).filter(Boolean).join('\n');
}

async function callOpenAI(messages) {
  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set on the server.');
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({ model: MODELS.gpt, messages }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || 'OpenAI API error.');
  return data.choices?.[0]?.message?.content || '';
}

async function callGrok(messages) {
  if (!process.env.XAI_API_KEY) throw new Error('XAI_API_KEY is not set on the server.');
  const r = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': `Bearer ${process.env.XAI_API_KEY}`,
    },
    body: JSON.stringify({ model: MODELS.grok, messages }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || 'Grok API error.');
  return data.choices?.[0]?.message?.content || '';
}

async function callGemini(messages) {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set on the server.');
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': `Bearer ${process.env.GEMINI_API_KEY}`,
    },
    body: JSON.stringify({ model: MODELS.gemini, messages }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || 'Gemini API error.');
  return data.choices?.[0]?.message?.content || '';
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`DNK AI running on http://localhost:${PORT}`));
