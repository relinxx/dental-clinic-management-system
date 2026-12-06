const VARIANT_MAP = {
  Active: "success",
  Confirmed: "success",
  Completed: "info",
  Pending: "warning",
  Inactive: "muted",
  Cancelled: "danger",
};

export default function Badge({ label, variant }) {
  const tone = variant || VARIANT_MAP[label] || "muted";
  return <span className={`badge badge-${tone}`}>{label}</span>;
}
