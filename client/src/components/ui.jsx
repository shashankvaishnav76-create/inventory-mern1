// Small reusable UI pieces shared across pages

export function StatCard({ label, value, hint, tone }) {
  return (
    <div className={`card stat-card ${tone || ''}`}>
      <span className="muted small">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const label = { OK: 'In stock', Low: 'Low stock', Out: 'Out of stock' }[status] || status;
  return <span className={`status status-${status}`}>{label}</span>;
}

export function BarChart({ data, unit = '' }) {
  if (data.length === 0) return <p className="muted">No data yet.</p>;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="bar-chart">
      {data.map((d) => (
        <li key={d.label}>
          <span className="bar-label" title={d.label}>{d.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(d.value / max) * 100}%` }} />
          </span>
          <span className="bar-value">{d.value}{unit}</span>
        </li>
      ))}
    </ul>
  );
}

export function Panel({ title, children, actions }) {
  return (
    <div className="card panel">
      <div className="panel-head">
        <h2>{title}</h2>
        {actions}
      </div>
      {children}
    </div>
  );
}
