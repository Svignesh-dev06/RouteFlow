export default function EmptyState({ icon = 'bi-inbox', title, message, action }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} aria-hidden="true" />
      {title && <h6 className="fw-bold mb-1">{title}</h6>}
      <p className="small text-muted mb-3">{message}</p>
      {action}
    </div>
  );
}
