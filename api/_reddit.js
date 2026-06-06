// Shared Reddit API helpers: app-only OAuth token (cached), authed GET, and
// metric gathering for a subreddit. Read-only — never posts or comments.

const TOKEN_URL = 'https://www.reddit.com/api/v1/access_token'
const API_BASE = 'https://oauth.reddit.com'

let cachedToken = null
let tokenExpiry = 0

function userAgent() {
  return process.env.REDDIT_USER_AGENT || 'web:reddit-niche-finder:v1.0 (by /u/anonymous)'
}

// app-only OAuth (client_credentials grant). Token lives ~1h; cache across warm invocations.
export async function getToken() {
  const now = Date.now()
  if (cachedToken && now < tokenExpiry - 60_000) return cachedToken

  const id = process.env.REDDIT_CLIENT_ID
  const secret = process.env.REDDIT_CLIENT_SECRET
  if (!id || !secret) {
    throw new Error('Missing REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET — set them in .env.local')
  }

  const basic = Buffer.from(`${id}:${secret}`).toString('base64')
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': userAgent(),
    },
    body: 'grant_type=client_credentials',
  })

  if (!res.ok) {
    const t = await res.text()
    throw new Error(`Reddit auth failed (${res.status}): ${t.slice(0, 200)}`)
  }

  const data = await res.json()
  cachedToken = data.access_token
  tokenExpiry = now + (data.expires_in || 3600) * 1000
  return cachedToken
}

export async function redditGet(path, params = {}) {
  const token = await getToken()
  const url = new URL(API_BASE + path)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': userAgent() },
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`Reddit GET ${path} failed (${res.status}): ${t.slice(0, 150)}`)
  }
  return res.json()
}

export async function searchSubreddits(query, limit = 8) {
  const data = await redditGet('/subreddits/search', {
    q: query,
    limit,
    sort: 'relevance',
    include_over_18: 'off',
  })
  return (data?.data?.children || []).map((c) => c.data)
}

// Simple bounded-concurrency map so we stay well under Reddit's 100 req/min limit.
export async function pMap(items, fn, concurrency = 4) {
  const results = []
  let i = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length || 1) }, async () => {
    while (i < items.length) {
      const idx = i++
      try {
        results[idx] = await fn(items[idx], idx)
      } catch (e) {
        results[idx] = { __error: e.message }
      }
    }
  })
  await Promise.all(workers)
  return results
}

function median(arr) {
  if (!arr.length) return 0
  const s = [...arr].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)
}

// Pull live metrics for one subreddit: about, rules, recent post cadence, weekly engagement.
export async function gatherMetrics(name) {
  const [about, rules, fresh, top] = await Promise.all([
    redditGet(`/r/${name}/about`).catch(() => null),
    redditGet(`/r/${name}/about/rules`).catch(() => null),
    redditGet(`/r/${name}/new`, { limit: 100 }).catch(() => null),
    redditGet(`/r/${name}/top`, { t: 'week', limit: 25 }).catch(() => null),
  ])

  const a = about?.data || {}

  // Estimate posts/day from the time span covered by the recent "new" listing.
  let postsPerDay = null
  const posts = (fresh?.data?.children || []).map((c) => c.data)
  if (posts.length > 1) {
    const newest = posts[0].created_utc
    const oldest = posts[posts.length - 1].created_utc
    const spanDays = (newest - oldest) / 86400
    if (spanDays > 0) postsPerDay = Math.round(posts.length / spanDays)
  }

  const topPosts = (top?.data?.children || []).map((c) => c.data)
  const medianScore = median(topPosts.map((p) => p.score || 0))
  const medianComments = median(topPosts.map((p) => p.num_comments || 0))

  const ruleList = rules?.rules || []
  const ruleText = ruleList
    .map((r) => `${r.short_name || ''} ${r.description || ''}`)
    .join(' ')
    .toLowerCase()
  const selfPromoRestricted =
    /self.?promo|self.?promotion|no advertising|no promotion|\bspam\b|9\s*[:to-]+\s*1|referral|affiliate/.test(
      ruleText
    )

  return {
    name,
    title: a.title || name,
    subscribers: a.subscribers ?? null,
    activeUsers: a.active_user_count ?? a.accounts_active ?? null,
    description: a.public_description || a.title || '',
    over18: !!a.over18,
    subredditType: a.subreddit_type,
    submissionType: a.submission_type,
    url: `https://www.reddit.com/r/${name}/`,
    postsPerDay,
    medianScore,
    medianComments,
    selfPromoRestricted,
    rules: ruleList.map((r) => r.short_name).filter(Boolean).slice(0, 8),
  }
}
