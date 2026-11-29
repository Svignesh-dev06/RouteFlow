const MILESTONES = [
  { key: 'pending', label: 'Booked', icon: 'bi-receipt' },
  { key: 'accepted', label: 'Accepted', icon: 'bi-check2-circle' },
  { key: 'picked_up', label: 'Picked Up', icon: 'bi-box-seam' },
  { key: 'in_transit', label: 'In Transit', icon: 'bi-truck' },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: 'bi-geo-alt' },
  { key: 'delivered', label: 'Delivered', icon: 'bi-house-check' },
];

export default function ShipmentTimeline({ status, timeline = [] }) {
  const isTerminated = status === 'cancelled' || status === 'rejected';
  const activeIdx = MILESTONES.findIndex((m) => m.key === status);

  return (
    <div>
      {!isTerminated ? (
        <div className="tracking-stepper">
          {MILESTONES.map((step, idx) => {
            const done = activeIdx >= idx;
            const current = activeIdx === idx;
            return (
              <div
                key={step.key}
                className={`tracking-step${done ? ' done' : ''}${current ? ' current' : ''}`}
              >
                <div className="tracking-step-dot">
                  <i className={`bi ${step.icon}`} />
                </div>
                <div className="small fw-semibold">{step.label}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="alert alert-danger d-flex align-items-center gap-2 my-3">
          <i className="bi bi-x-octagon-fill fs-5" />
          <div>
            <strong className="text-capitalize">Shipment {status}</strong>
            <div className="small">This shipment is no longer active. See event log below for details.</div>
          </div>
        </div>
      )}

      <hr className="my-4" />
      <h6 className="fw-bold mb-3">Activity & Status Timeline</h6>

      {timeline.length === 0 ? (
        <p className="text-muted small mb-0">No tracking events recorded yet.</p>
      ) : (
        <div className="timeline-feed">
          {[...timeline].reverse().map((ev, i) => (
            <div key={i} className="timeline-item">
              <span className="timeline-dot" />
              <div className="d-flex justify-content-between flex-wrap gap-1">
                <strong className="small text-dark">{ev.title}</strong>
                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ''}
                </span>
              </div>
              {ev.note && <div className="text-muted small mt-1">{ev.note}</div>}
              {ev.location && (
                <div className="text-primary small mt-1">
                  <i className="bi bi-geo-alt me-1" />
                  {ev.location}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
