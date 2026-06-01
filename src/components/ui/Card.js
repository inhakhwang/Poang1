export default function Card({ step, title, children, className = "" }) {
  return (
    <section className={`card ${className}`} aria-label={title}>
      {(title || step) && (
        <div className="card-head">
          {step != null && <span className="card-step" aria-hidden="true">{step}</span>}
          {title && <h2 className="card-title">{title}</h2>}
        </div>
      )}
      {children}
    </section>
  );
}
