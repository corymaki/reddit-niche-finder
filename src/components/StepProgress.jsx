export default function StepProgress({ steps, current }) {
  return (
    <div className="steps">
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'pending'
        return (
          <div key={s} className={`step ${state}`}>
            <span className="dot">{i < current ? '✓' : i + 1}</span>
            <span className="step-label">{s}</span>
          </div>
        )
      })}
    </div>
  )
}
