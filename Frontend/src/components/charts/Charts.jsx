import { useState } from 'react';

export function ShipmentTrendChart({ data = [], height = 220, primaryLabel = 'Total Shipments', secondaryLabel = 'Delivered' }) {
  const [hovered, setHovered] = useState(null);

  if (!data.length) {
    return <div className="empty-state py-4"><i className="bi bi-bar-chart d-block" />No trend data yet</div>;
  }

  const maxVal = Math.max(...data.map((d) => Math.max(d.total || d.shipments || 0, d.delivered || 0)), 4);
  const w = 520;
  const h = height;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const chartW = w - padL - padR;
  const chartH = h - padT - padB;
  const stepX = chartW / Math.max(data.length, 1);
  const barW = Math.min(24, stepX * 0.34);

  return (
    <div className="position-relative">
      <div className="d-flex justify-content-end gap-3 mb-2 small">
        <span className="d-inline-flex align-items-center gap-1 text-muted">
          <span className="rounded-1 d-inline-block" style={{ width: 10, height: 10, background: 'var(--color-primary)' }} />
          {primaryLabel}
        </span>
        <span className="d-inline-flex align-items-center gap-1 text-muted">
          <span className="rounded-1 d-inline-block" style={{ width: 10, height: 10, background: '#10b981' }} />
          {secondaryLabel}
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-100" style={{ maxHeight: height }}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + chartH * (1 - t);
          const val = Math.round(maxVal * t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--color-border)" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--color-muted)">
                {val}
              </text>
            </g>
          );
        })}

        {data.map((item, idx) => {
          const totalVal = item.total ?? item.shipments ?? 0;
          const delVal = item.delivered ?? 0;
          const cx = padL + idx * stepX + stepX / 2;
          const totalH = (totalVal / maxVal) * chartH;
          const delH = (delVal / maxVal) * chartH;

          return (
            <g
              key={item.month + idx}
              onMouseEnter={() => setHovered({ idx, item, totalVal, delVal })}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={cx - barW - 2}
                y={padT + chartH - totalH}
                width={barW}
                height={Math.max(totalH, 2)}
                rx="3"
                fill={hovered?.idx === idx ? 'var(--primary-dark)' : 'var(--color-primary)'}
              />
              <rect
                x={cx + 2}
                y={padT + chartH - delH}
                width={barW}
                height={Math.max(delH, 2)}
                rx="3"
                fill={hovered?.idx === idx ? '#059669' : '#10b981'}
              />
              <text x={cx} y={h - 10} textAnchor="middle" fontSize="11" fill="var(--color-muted)" fontWeight="500">
                {item.month}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div
          className="position-absolute top-0 start-0 border rounded px-3 py-2 small"
          style={{
            pointerEvents: 'none',
            fontSize: '0.78rem',
            background: 'var(--color-surface)',
            color: 'var(--color-text)',
          }}
        >
          <strong>{hovered.item.month}</strong>: {hovered.totalVal} total, {hovered.delVal} delivered
        </div>
      )}
    </div>
  );
}

export function DonutBreakdownChart({ items = [], centerLabel = 'Total' }) {
  const total = items.reduce((s, i) => s + (i.value || 0), 0);
  const size = 156;
  const stroke = 18;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce(
    (acc, item) => {
      const pct = total > 0 ? item.value / total : 0;
      const dash = pct * circumference;
      const entry = {
        ...item,
        dash,
        offset: -acc.cumulative,
      };
      return {
        cumulative: acc.cumulative + dash,
        list: [...acc.list, entry],
      };
    },
    { cumulative: 0, list: [] }
  ).list;

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
      <div className="position-relative d-flex align-items-center justify-content-center" style={{ width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-border)" strokeWidth={stroke} />
          {total > 0 &&
            segments.map((seg) => (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={stroke}
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
              />
            ))}
        </svg>
        <div className="position-absolute text-center">
          <div className="fs-4 fw-bold lh-1">{total}</div>
          <small className="text-muted" style={{ fontSize: '0.72rem' }}>{centerLabel}</small>
        </div>
      </div>

      <div className="flex-grow-1 w-100">
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.label} className="d-flex justify-content-between align-items-center mb-2 small">
              <span className="d-flex align-items-center gap-2 text-muted">
                <span className="rounded-circle d-inline-block" style={{ width: 9, height: 9, background: item.color }} />
                {item.label}
              </span>
              <span className="fw-semibold">
                {item.value} <span className="text-muted fw-normal">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
