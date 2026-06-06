// POST { keywords: string[] } -> searches Reddit for each keyword, dedupes,
// keeps the top N by size, and pulls live metrics for each.
import { getToken, searchSubreddits, gatherMetrics, pMap } from './_reddit.js'

const CAP = 15

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const { keywords } = req.body || {}
    if (!Array.isArray(keywords) || !keywords.length) {
      return res.status(400).json({ error: 'keywords array required' })
    }

    // Validate Reddit auth up front so credential/auth problems surface as a
    // clear error instead of being swallowed by the per-keyword pMap below.
    await getToken()

    // Search each keyword (cap to 12 to respect rate limits).
    const searchResults = await pMap(keywords.slice(0, 12), (kw) => searchSubreddits(kw, 8), 4)

    // Dedupe by subreddit name; keep public subs only.
    const byName = new Map()
    for (const list of searchResults) {
      if (!Array.isArray(list)) continue
      for (const sub of list) {
        if (!sub?.display_name) continue
        if (sub.subreddit_type && sub.subreddit_type !== 'public') continue
        const key = sub.display_name.toLowerCase()
        if (!byName.has(key)) byName.set(key, sub)
      }
    }

    let candidates = [...byName.values()].sort(
      (a, b) => (b.subscribers || 0) - (a.subscribers || 0)
    )
    const truncated = candidates.length > CAP
    candidates = candidates.slice(0, CAP)

    // Gather live metrics for each candidate.
    const metrics = await pMap(
      candidates.map((c) => c.display_name),
      (name) => gatherMetrics(name),
      4
    )
    const subreddits = metrics.filter((m) => m && !m.__error && m.subscribers != null)

    res.status(200).json({ subreddits, totalFound: byName.size, truncated, cap: CAP })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
