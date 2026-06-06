import { useState } from 'react'
import { analyzeBrand, findSubreddits, recommend } from './lib/api.js'
import BrandForm from './components/BrandForm.jsx'
import StepProgress from './components/StepProgress.jsx'
import BrandProfileCard from './components/BrandProfileCard.jsx'
import ResultsList from './components/ResultsList.jsx'

const STEPS = ['Understanding brand', 'Searching Reddit', 'Ranking communities']

export default function App() {
  const [running, setRunning] = useState(false)
  const [stepIndex, setStepIndex] = useState(-1)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState(null)
  const [results, setResults] = useState(null)
  const [meta, setMeta] = useState(null)

  async function run(form) {
    setRunning(true)
    setError('')
    setProfile(null)
    setResults(null)
    setMeta(null)
    try {
      setStepIndex(0)
      const p = await analyzeBrand(form)
      setProfile(p)

      setStepIndex(1)
      const found = await findSubreddits(p.searchKeywords)
      setMeta({
        totalFound: found.totalFound,
        truncated: found.truncated,
        cap: found.cap,
        analyzed: found.subreddits.length,
      })
      if (!found.subreddits.length) {
        throw new Error('No subreddits found for these keywords. Try adding notes or a different URL.')
      }

      setStepIndex(2)
      const recs = await recommend(p, found.subreddits)

      // Merge Claude's recommendations back onto the raw metrics by subreddit name.
      const byName = new Map(found.subreddits.map((s) => [s.name.toLowerCase(), s]))
      const merged = (recs.recommendations || [])
        .map((r) => {
          const key = (r.subreddit || '').toLowerCase().replace(/^r\//, '')
          const m = byName.get(key)
          return m ? { ...m, ...r } : null
        })
        .filter(Boolean)
        .sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0))

      setResults(merged)
      setStepIndex(3)
    } catch (e) {
      setError(e.message)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="app">
      <header className="hero">
        <h1>
          Reddit <span className="accent">Niche Finder</span>
        </h1>
        <p>
          Find the subreddits where your brand belongs — with live metrics and AI-crafted post &amp;
          comment angles.
        </p>
      </header>

      <BrandForm onSubmit={run} disabled={running} />

      {error && <div className="error">⚠️ {error}</div>}
      {(running || results) && <StepProgress steps={STEPS} current={stepIndex} />}
      {profile && <BrandProfileCard profile={profile} />}
      {results && <ResultsList results={results} meta={meta} />}

      <footer className="foot">Read-only Reddit data · You decide what to post.</footer>
    </div>
  )
}
