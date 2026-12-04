export default function StatCard({ title, value, icon, colorClass = 'text-primary', bgClass = 'bg-primary-subtle', sub, colClass = 'col-sm-6 col-xl-3' }) {
  return (
    <div className={colClass}>
      <div className="stat-card card h-100">
        <div className="card-body d-flex align-items-center gap-3">
          <div className={`stat-icon ${bgClass}`}>
            <i className={`bi ${icon} ${colorClass}`} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-muted small fw-medium text-truncate">{title}</div>
            <div className="fs-4 fw-bold lh-sm my-1">{value ?? '—'}</div>
            {sub && <div className="text-muted text-truncate" style={{ fontSize: '0.75rem' }}>{sub}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
