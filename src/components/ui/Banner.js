export default function Banner({ type = "success", children }) {
  const icon = type === "success" ? "✅" : type === "error" ? "⚠️" : "ℹ️";
  return (
    <div className={`banner banner-${type}`} role="status">
      <span aria-hidden="true">{icon}</span>
      <span>{children}</span>
    </div>
  );
}
