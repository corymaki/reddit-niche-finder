import { useState } from 'react'

export default function BrandForm({ onSubmit, disabled }) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [notes, setNotes] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!name && !url) return
    onSubmit({ name: name.trim(), url: url.trim(), notes: notes.trim() })
  }

  return (
    <form className="card form" onSubmit={submit}>
      <label>
        Brand / your name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Cory Maki"
        />
      </label>
      <label>
        Website URL
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="e.g. corymaki.com"
        />
      </label>
      <label>
        Notes <span className="muted">(optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Anything else about your brand, goals, or audience"
        />
      </label>
      <button type="submit" disabled={disabled}>
        {disabled ? 'Analyzing…' : 'Find my subreddits'}
      </button>
    </form>
  )
}
