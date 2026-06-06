// POST { brandProfile, candidates } -> Claude ranks each subreddit for fit and
// returns tailored post angles, comment opportunities, and self-promo cautions.
import { structured } from './_anthropic.js'

const SCHEMA = {
  type: 'object',
  properties: {
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          subreddit: { type: 'string', description: 'Subreddit name without the r/ prefix.' },
          relevanceScore: { type: 'number', description: '0-100 fit score for this brand.' },
          whyItFits: { type: 'string' },
          postAngles: {
            type: 'array',
            items: { type: 'string' },
            description: '2-4 specific post ideas tailored to this community and brand.',
          },
          commentOpportunities: {
            type: 'array',
            items: { type: 'string' },
            description: '1-3 ways to add value in comments/discussions.',
          },
          selfPromoCaution: {
            type: 'string',
            description: 'Note about self-promotion rules; empty string if none apply.',
          },
        },
        required: [
          'subreddit',
          'relevanceScore',
          'whyItFits',
          'postAngles',
          'commentOpportunities',
          'selfPromoCaution',
        ],
      },
    },
  },
  required: ['recommendations'],
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const { brandProfile, candidates } = req.body || {}
    if (!brandProfile || !Array.isArray(candidates)) {
      return res.status(400).json({ error: 'brandProfile and candidates required' })
    }

    const slim = candidates.map((c) => ({
      name: c.name,
      subscribers: c.subscribers,
      activeUsers: c.activeUsers,
      description: c.description,
      postsPerDay: c.postsPerDay,
      medianScore: c.medianScore,
      medianComments: c.medianComments,
      selfPromoRestricted: c.selfPromoRestricted,
      rules: c.rules,
    }))

    const prompt = [
      'BRAND PROFILE:',
      JSON.stringify(brandProfile, null, 2),
      '',
      'CANDIDATE SUBREDDITS (with live metrics):',
      JSON.stringify(slim, null, 2),
      '',
      'For each subreddit, rate how well it fits this brand for posting and commenting (0-100).',
      'Give specific post angles and comment opportunities tailored to BOTH the community and the brand.',
      'If self-promotion is restricted, explain how to add value without breaking the rules.',
      'Only include subreddits with a genuine fit; you may omit clearly irrelevant ones.',
    ].join('\n')

    const result = await structured({
      system:
        'You are a Reddit community-marketing strategist. You give honest, specific, rule-respecting advice and prioritize genuine value to communities over promotion.',
      prompt,
      toolName: 'subreddit_recommendations',
      schema: SCHEMA,
      maxTokens: 4096,
    })

    res.status(200).json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
