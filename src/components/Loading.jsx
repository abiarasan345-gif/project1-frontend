export default function Loading({ fullPage = false, label = 'Loading' }) {
  return (
    <div className={`loading-state${fullPage ? ' loading-full' : ''}`} role="status">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}
