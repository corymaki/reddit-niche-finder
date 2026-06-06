function fmt(n) {
  if (n == null) return '—'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k'
  return String(n)
}

export default function SubredditCard({ data }) {
  const score = Math.round(data.relevanceScore || 0)
  const scoreClass = score >= 75 ? 'high' : score >= 50 ? 'mid' : 'low'

  return (
    <div className="card subreddit">
      <div className="sub-head">
        <a href={data.url} target="_blank" rel="noreferrer" className="sub-name">
          r/{data.name}
        </a>
        <span className={`score ${scoreClass}`} title="AI relevance score">
          {score}
        </span>
      </div>

      {data.over18 && <span className="badge nsfw">NSFW</span>}
      {data.description && <p className="muted small desc">{data.description}</p>}

      <div className="metrics">
        <div>
          <span className="m-val">{fmt(data.subscribers)}</span>
          <span className="m-lab">members</span>
        </div>
        <div>
          <span className="m-val">{fmt(data.activeUsers)}</span>
          <span className="m-lab">online</span>
        </div>
        <div>
          <span className="m-val">{data.postsPerDay ?? '—'}</span>
          <span className="m-lab">posts/day</span>
        </div>
        <div>
          <span className="m-val">{fmt(data.medianScore)}</span>
          <span className="m-lab">med. upvotes</span>
        </div>
        <div>
          <span className="m-val">{fmt(data.medianComments)}</span>
          <span className="m-lab">med. comments</span>
        </div>
      </div>

      {data.whyItFits && <p className="why">{data.whyItFits}</p>}

      {data.postAngles?.length > 0 && (
        <div className="angles">
          <strong>Post angles</strong>
          <ul>
            {data.postAngles.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {data.commentOpportunities?.length > 0 && (
        <div className="angles">
          <strong>Comment opportunities</strong>
          <ul>
            {data.commentOpportunities.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {(data.selfPromoCaution || data.selfPromoRestricted) && (
        <div className="caution">
          ⚠️ {data.selfPromoCaution || 'This community restricts self-promotion — lead with value, not links.'}
        </div>
      )}
    </div>
  )
}
