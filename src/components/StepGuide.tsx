export function StepGuide({
  title,
  steps,
}: {
  title: string;
  steps: Array<{ title: string; detail: string }>;
}) {
  return (
    <section className="card how-card" aria-label={title}>
      <h2 className="guide-title">{title}</h2>
      <ol className="how-steps numbered-steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className="step-num" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <strong>{step.title}</strong>
              <span>{step.detail}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ProgressBar({ step, total, label }: { step: number; total: number; label: string }) {
  const pct = Math.round((step / total) * 100);
  return (
    <div className="progress-wrap" aria-label={label}>
      <div className="progress-meta">
        <strong>
          Step {step} of {total}
        </strong>
        <span>{label}</span>
      </div>
      <div className="progress-track" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
