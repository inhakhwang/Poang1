export default function Loading({ text = "처리 중입니다..." }) {
  return (
    <div className="loading-backdrop" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="loading-text">{text}</p>
    </div>
  );
}
