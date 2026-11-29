import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { cancelMyShipment, getMyShipments } from '../../services/customerPortalService';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import ConfirmModal from '../../components/common/ConfirmModal';
import errorMessage from '../../services/errorMessage';

export default function CustomerShipments() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    getMyShipments({ status: statusFilter || undefined, search: search || undefined })
      .then(({ data }) => setShipments(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load shipments.')))
      .finally(() => setLoading(false));
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    getMyShipments({ status: statusFilter || undefined, search: search || undefined })
      .then(({ data }) => { if (active) setShipments(data.data || []); })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load shipments.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, search]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelMyShipment(cancelTarget, 'Cancelled by customer from shipment history');
      setCancelTarget(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to cancel shipment.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-1">My Shipments</h4>
          <p className="text-muted small mb-0">View shipment history, carrier assignments, and delivery timelines.</p>
        </div>
        <Link to="/customer/book-shipment" className="btn btn-primary btn-sm">
          <i className="bi bi-plus-lg me-1" />Book New Shipment
        </Link>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-card card">
        <div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <strong className="small">All Bookings ({shipments.length})</strong>
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-select form-select-sm" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="picked_up">Picked Up</option>
              <option value="in_transit">In Transit</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>
            <input className="form-control form-control-sm search-box" placeholder="Search tracking ID or address..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-responsive">
          {loading ? (
            <Loader />
          ) : shipments.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-box-seam d-block" />
              <p className="mb-2">No shipments match your filter.</p>
              <Link to="/customer/book-shipment" className="btn btn-primary btn-sm">Book Shipment</Link>
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Pickup → Delivery</th>
                  <th>Service</th>
                  <th>Provider</th>
                  <th>Status</th>
                  <th>Cost</th>
                  <th>Booked</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary fw-semibold">{s.trackingId}</code></td>
                    <td>
                      <div className="small text-truncate" style={{ maxWidth: 230 }}>{s.pickupAddress}</div>
                      <div className="small text-muted text-truncate" style={{ maxWidth: 230 }}>→ {s.deliveryAddress}</div>
                    </td>
                    <td className="small text-capitalize">{s.serviceType?.replace(/_/g, ' ')}</td>
                    <td className="small">{s.provider?.companyName || <span className="text-muted">Open Network</span>}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="small fw-semibold">₹{s.estimatedCost || 0}</td>
                    <td className="small text-muted">{new Date(s.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="d-flex gap-1">
                        <Link to={`/customer/shipments/${s._id}`} className="btn btn-outline-primary action-btn">View</Link>
                        {['pending', 'accepted'].includes(s.status) && (
                          <button className="btn btn-outline-danger action-btn" onClick={() => setCancelTarget(s._id)}>Cancel</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmModal
        show={!!cancelTarget}
        title="Cancel Shipment"
        message="Are you sure you want to cancel this shipment booking?"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
        loading={cancelling}
      />
    </>
  );
}
