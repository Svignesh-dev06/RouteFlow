import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { trackShipmentPublic } from '../../services/publicService';
import { getMyShipments } from '../../services/customerPortalService';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentTimeline from '../../components/common/ShipmentTimeline';
import ShipmentRouteOverview from '../../components/common/ShipmentRouteOverview';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function CustomerTracking() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [trackingId, setTrackingId] = useState(initialId);
  const [activeShipments, setActiveShipments] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLookup = useCallback(async (id) => {
    const clean = String(id || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await trackShipmentPublic(clean);
      setResult(data.data);
    } catch (err) {
      setError(errorMessage(err, 'Shipment not found.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getMyShipments()
      .then(({ data }) => setActiveShipments((data.data || []).filter((s) => !['delivered', 'cancelled', 'rejected'].includes(s.status))))
      .catch(() => {});
    if (initialId) {
      trackShipmentPublic(initialId.trim())
        .then(({ data }) => setResult(data.data))
        .catch((err) => setError(errorMessage(err, 'Shipment not found.')));
    }
  }, [initialId]);

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Track Shipment</h4>
        <p className="text-muted small mb-0">Search any RouteFlow tracking ID or pick one of your active shipments below.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleLookup(trackingId);
        }}
        className="rf-card p-3 mb-4"
      >
        <div className="input-group">
          <input
            type="text"
            className="form-control"
            placeholder="Enter Tracking ID (e.g. RF-...)"
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary px-4" disabled={loading}>
            {loading ? 'Searching...' : 'Track'}
          </button>
        </div>
      </form>

      {activeShipments.length > 0 && (
        <div className="mb-4">
          <div className="small fw-semibold text-muted mb-2">Your Active Shipments (click to inspect):</div>
          <div className="d-flex flex-wrap gap-2">
            {activeShipments.map((s) => (
              <button
                key={s._id}
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => {
                  setTrackingId(s.trackingId);
                  handleLookup(s.trackingId);
                }}
              >
                {s.trackingId} &bull; {s.status.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && <Loader />}
      {error && <div className="alert alert-warning">{error}</div>}

      {result && (
        <div className="rf-card p-4">
          <div className="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
            <div>
              <span className="text-muted small">Tracking ID</span>
              <h5 className="fw-bold text-primary mb-0">{result.trackingId}</h5>
            </div>
            <StatusBadge status={result.status} />
          </div>
          <div className="row g-3 mb-3 small">
            <div className="col-md-4"><strong>From:</strong> {result.pickupAddress}</div>
            <div className="col-md-4"><strong>To:</strong> {result.deliveryAddress}</div>
            <div className="col-md-4"><strong>Current Location:</strong> {result.currentLocation || 'Origin'}</div>
          </div>
          <ShipmentRouteOverview pickup={result.pickupAddress} currentLocation={result.currentLocation} delivery={result.deliveryAddress} />
          <ShipmentTimeline status={result.status} timeline={result.timeline} />
          <div className="mt-3 text-end">
            <Link to="/customer/shipments" className="btn btn-sm btn-outline-secondary">Go to My Shipments</Link>
          </div>
        </div>
      )}
    </>
  );
}
