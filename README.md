# Reddit Niche Finder

Enter your **brand/name + website**, and the tool:

1. Uses **Claude** to understand your brand and generate smart search keywords.
2. Searches the **Reddit API** for relevant subreddits and pulls **live metrics**
   (subscribers, users online, posts/day, median upvotes & comments, rules).
3. Returns **ranked recommendations** with a relevance score, tailored **post angles**,
   **comment opportunities**, and **self-promotion cautions**.

It's **read-only** — it recommends communities; you decide what to post.

## Architecture

- **Frontend:** React + Vite (single page, 3-step flow).
- **Backend:** Vercel serverless functions in `/api` that hold your API keys server-side.
  - `analyze-brand.js` — website fetch + Claude brand profile
  - `find-subreddits.js` — Reddit search + per-subreddit metrics
  - `recommend.js` — Claude ranking + angles
- Local dev runs the same `/api` files via a small Vite middleware (no Vercel CLI needed).

## Setup

### 1. Create a Reddit app (2 minutes)

1. Go to <https://www.reddit.com/prefs/apps> (logged in).
2. Click **"create another app…"** at the bottom.
3. Fill in:
   - **name:** `reddit-niche-finder` (anything)
   - **type:** select **web app**
   - **redirect uri:** `http://localhost:3000` (required field; not actually used for read-only)
4. Click **create app**.
5. Copy the two values:
   - **client ID** — the short string just under the app's name (under "web app").
   - **secret** — the value labeled `secret`.

### 2. Add your secrets

```bash
cp .env.example .env.local
```

Then edit `.env.local`:

```
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_secret
REDDIT_USER_AGENT=web:reddit-niche-finder:v1.0 (by /u/YOUR_REDDIT_USERNAME)
ANTHROPIC_API_KEY=sk-ant-...
CLAUDE_MODEL=claude-sonnet-4-6
```

> The `User-Agent` must include your real Reddit username — Reddit throttles generic agents.

### 3. Install & run

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. Import it at <https://vercel.com/new> (framework auto-detected as Vite).
3. Add the same four env vars under **Project → Settings → Environment Variables**.
4. Deploy.

## Notes

- Caps analysis at the top ~15 subreddits per run to respect Reddit's 100 req/min limit.
- Reddit token is cached (~1h) across warm serverless invocations.
- Switch `CLAUDE_MODEL` to `claude-opus-4-8` for richer recommendations.
