async function post(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export const analyzeBrand = (payload) => post('/api/analyze-brand', payload)
export const findSubreddits = (keywords) => post('/api/find-subreddits', { keywords })
export const recommend = (brandProfile, candidates) =>
  post('/api/recommend', { brandProfile, candidates })
