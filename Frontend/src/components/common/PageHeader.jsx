export default function PageHeader({ title, subtitle, eyebrow, actions }) {
  return (
    <div className="page-header d-flex flex-wrap justify-content-between align-items-end gap-3">
      <div>
        {eyebrow && (
          <div className="text-uppercase fw-bold small mb-1" style={{ color: 'var(--color-primary)', letterSpacing: '0.06em', fontSize: '0.7rem' }}>
            {eyebrow}
          </div>
        )}
        <h4 className="mb-1">{title}</h4>
        {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
