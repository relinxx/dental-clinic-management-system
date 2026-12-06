export default function StatCard({ label, value, caption, tone = "default" }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {caption ? <span className="stat-caption">{caption}</span> : null}
    </article>
  );
}
