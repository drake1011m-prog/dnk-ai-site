# DNK AI

A standalone chat site with a Claude / GPT / Grok picker. The browser never
holds an API key — it talks to this small Express server, which holds the
keys and calls each provider.

## 1. Get API keys
Only set the keys for the providers you actually want live; visitors can
pick any provider whose key is present on the server.
- Claude: https://console.anthropic.com/settings/keys
- GPT: https://platform.openai.com/api-keys
- Grok: https://console.x.ai

## 2. Configure
```
cp .env.example .env
```
Paste your key(s) into `.env`. Never commit this file or put a key in the
frontend — `public/index.html` only ever calls your own `/api/chat` route.

## 3. Run locally
```
npm install
npm start
```
Open http://localhost:3000

## 4. Deploy
Any Node host works (Render, Railway, Fly.io, a VPS, etc.):
1. Push this folder to a git repo.
2. Create a new Node web service pointing at it, start command `npm start`.
3. Add the same environment variables from `.env` in the host's dashboard —
   never upload the `.env` file itself.
4. Point your domain at the host once it's live.

Vercel/Netlify work too, but they run serverless functions rather than a
long-lived server — `server.js` would need to be adapted into an API route
for either of those; ask if you want that version instead.

## Updating models
Each provider's current model id lives in the `MODELS` object at the top of
`server.js`. Swap a value there any time a provider ships a new model —
nothing else in the file needs to change.
