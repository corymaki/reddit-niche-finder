import { useState } from 'react'
import SubredditCard from './SubredditCard.jsx'

export default function ResultsList({ results, meta }) {
  const [sort, setSort] = useState('relevance')

  const sorted = [...results].sort((a, b) => {
    if (sort === 'subscribers') return (b.subscribers || 0) - (a.subscribers || 0)
    if (sort === 'activity') return (b.postsPerDay || 0) - (a.postsPerDay || 0)
    return (b.relevanceScore || 0) - (a.relevanceScore || 0)
  })

  return (
    <div className="results">
      <div className="results-head">
        <h2>{results.length} recommended communities</h2>
        <label className="sort">
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="relevance">Relevance</option>
            <option value="subscribers">Subscribers</option>
            <option value="activity">Activity (posts/day)</option>
          </select>
        </label>
      </div>

      {meta?.truncated && (
        <p className="muted small">
          Found {meta.totalFound} communities; analyzed the top {meta.cap} by size.
        </p>
      )}

      <div className="card-grid">
        {sorted.map((r) => (
          <SubredditCard key={r.name} data={r} />
        ))}
      </div>
    </div>
  )
}
