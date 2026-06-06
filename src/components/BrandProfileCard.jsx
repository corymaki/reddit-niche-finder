export default function BrandProfileCard({ profile }) {
  return (
    <div className="card profile">
      <h2>Brand understanding</h2>
      {!profile.fetchedSite && (
        <p className="muted small">
          (Couldn't fetch the website — analysis based on the name/notes only.)
        </p>
      )}
      <p className="summary">{profile.brandSummary}</p>

      <div className="profile-grid">
        <div>
          <strong>Industry</strong>
          <span>{profile.industry}</span>
        </div>
        <div>
          <strong>Audience</strong>
          <span>{profile.audience}</span>
        </div>
      </div>

      {profile.topics?.length > 0 && (
        <div className="tags">
          {profile.topics.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
      )}

      {profile.searchKeywords?.length > 0 && (
        <details>
          <summary>Search keywords used ({profile.searchKeywords.length})</summary>
          <div className="tags">
            {profile.searchKeywords.map((k) => (
              <span key={k} className="tag muted-tag">
                {k}
              </span>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
