import { useEffect, useState } from 'react';
import { acceptShipmentRequest, getIncomingRequests, rejectShipmentRequest } from '../../services/providerPortalService';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function ProviderRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    getIncomingRequests()
      .then(({ data }) => setRequests(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load incoming requests.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getIncomingRequests()
      .then(({ data }) => setRequests(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load incoming requests.')))
      .finally(() => setLoading(false));
  }, []);

  const handleAccept = async (id) => {
    setBusyId(id);
    try {
      await acceptShipmentRequest(id);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to accept request.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget._id);
    try {
      await rejectShipmentRequest(rejectTarget._id, rejectReason);
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to decline request.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Incoming Shipment Requests</h4>
        <p className="text-muted small mb-0">Review bookings assigned to your organization or open carrier requests.</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">Pending Queue ({requests.length})</strong>
        </div>
        <div className="table-responsive">
          {loading ? (
            <Loader />
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-inbox d-block" />
              No pending shipment requests at the moment.
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Pickup → Delivery</th>
                  <th>Cargo &amp; Service</th>
                  <th>Est. Value</th>
                  <th>Type</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r._id}>
                    <td><code className="text-primary fw-semibold">{r.trackingId}</code></td>
                    <td className="small">
                      <div className="fw-semibold">{r.customer?.name || '—'}</div>
                      <div className="text-muted">{r.customer?.phone || ''}</div>
                    </td>
                    <td className="small">
                      <div className="text-truncate" style={{ maxWidth: 240 }}>{r.pickupAddress}</div>
                      <div className="text-muted text-truncate" style={{ maxWidth: 240 }}>→ {r.deliveryAddress}</div>
                    </td>
                    <td className="small">
                      <span className="text-capitalize fw-semibold">{r.serviceType?.replace(/_/g, ' ')}</span>
                      <div className="text-muted">{r.weightKg} kg &bull; {r.packageType}</div>
                    </td>
                    <td className="small fw-bold text-primary">₹{r.estimatedCost || 0}</td>
                    <td>
                      <StatusBadge
                        status={r.provider ? 'accepted' : 'pending'}
                        label={r.provider ? 'Direct Request' : 'Open Network'}
                      />
                    </td>
                    <td>
                      <div className="d-flex gap-1">
                        <button
                          className="btn btn-success action-btn"
                          disabled={busyId === r._id}
                          onClick={() => handleAccept(r._id)}
                        >
                          <i className="bi bi-check-lg me-1" />Accept
                        </button>
                        {r.provider && (
                          <button
                            className="btn btn-outline-danger action-btn"
                            disabled={busyId === r._id}
                            onClick={() => { setRejectTarget(r); setRejectReason(''); }}
                          >
                            Reject
                          </button>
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

      {rejectTarget && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Decline Request {rejectTarget.trackingId}</h5>
                <button className="btn-close" onClick={() => setRejectTarget(null)} />
              </div>
              <form onSubmit={handleReject}>
                <div className="modal-body">
                  <label className="form-label small fw-semibold">Reason for Rejection *</label>
                  <textarea
                    className="form-control form-control-sm"
                    rows={3}
                    placeholder="e.g. No heavy trailer available for requested pickup window"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    required
                  />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRejectTarget(null)}>Cancel</button>
                  <button type="submit" className="btn btn-danger btn-sm" disabled={busyId === rejectTarget._id}>Confirm Reject</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
