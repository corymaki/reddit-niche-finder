// POST { name, url, notes } -> fetches the website, asks Claude to build a brand
// profile and a set of subreddit search keywords.
import { structured } from './_anthropic.js'

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function fetchSiteText(url) {
  try {
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`
    const res = await fetch(normalized, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RedditNicheFinder/1.0)' },
      redirect: 'follow',
    })
    if (!res.ok) return ''
    const html = await res.text()
    return stripHtml(html).slice(0, 6000)
  } catch {
    return ''
  }
}

const SCHEMA = {
  type: 'object',
  properties: {
    brandSummary: { type: 'string', description: '2-3 sentence summary of the brand or person.' },
    industry: { type: 'string', description: 'The industry / niche, short.' },
    audience: { type: 'string', description: 'Who the target audience is.' },
    topics: {
      type: 'array',
      items: { type: 'string' },
      description: '5-10 core topics the brand is associated with.',
    },
    searchKeywords: {
      type: 'array',
      items: { type: 'string' },
      description:
        '8-12 keywords/phrases to find relevant subreddits. Favor topic and community terms over the literal brand name.',
    },
  },
  required: ['brandSummary', 'industry', 'audience', 'topics', 'searchKeywords'],
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const { name, url, notes } = req.body || {}
    if (!name && !url) return res.status(400).json({ error: 'Provide a name and/or website URL.' })

    const siteText = url ? await fetchSiteText(url) : ''
    const prompt = [
      `Brand/person name: ${name || '(not provided)'}`,
      `Website: ${url || '(not provided)'}`,
      notes ? `Extra notes: ${notes}` : '',
      '',
      'Website content (extracted text):',
      `"""${siteText || '(could not fetch website content)'}"""`,
      '',
      'Analyze this brand/person and produce a profile plus subreddit search keywords.',
    ].join('\n')

    const result = await structured({
      system:
        'You are a community-marketing strategist who helps brands find relevant Reddit communities. Be concrete and specific; avoid generic filler.',
      prompt,
      toolName: 'brand_profile',
      schema: SCHEMA,
    })

    res.status(200).json({ ...result, fetchedSite: !!siteText })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
