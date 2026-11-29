import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { trackShipmentPublic } from '../../services/publicService';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentTimeline from '../../components/common/ShipmentTimeline';
import ShipmentRouteOverview from '../../components/common/ShipmentRouteOverview';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function TrackShipmentPage() {
  const { trackingId: paramId } = useParams();
  const navigate = useNavigate();
  const [inputId, setInputId] = useState(paramId || '');
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = useCallback(async (id) => {
    const clean = String(id || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    setShipment(null);
    try {
      const { data } = await trackShipmentPublic(clean);
      setShipment(data.data);
    } catch (err) {
      setError(errorMessage(err, 'Unable to find shipment with that tracking ID.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!paramId) return;
    let active = true;
    trackShipmentPublic(paramId.trim())
      .then(({ data }) => {
        if (active) {
          setError('');
          setShipment(data.data);
        }
      })
      .catch((err) => {
        if (active) {
          setShipment(null);
          setError(errorMessage(err, 'Unable to find shipment with that tracking ID.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [paramId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputId.trim()) return;
    navigate(`/track/${encodeURIComponent(inputId.trim())}`);
    lookup(inputId.trim());
  };

  return (
    <section className="py-5 bg-light" style={{ minHeight: '75vh' }}>
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="text-center mb-4">
          <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">Live Shipment Tracker</span>
          <h2 className="fw-bold">Track Your RouteFlow Shipment</h2>
          <p className="text-muted">Enter your tracking number (e.g. <code>RF-...</code>) to view real-time status and milestone history.</p>
        </div>

        <form onSubmit={handleSubmit} className="rf-card p-3 mb-4">
          <div className="input-group input-group-lg">
            <span className="input-group-text bg-white border-end-0 text-primary">
              <i className="bi bi-radar" />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Enter Tracking ID..."
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary px-4 fw-semibold" disabled={loading}>
              {loading ? 'Searching...' : 'Track Shipment'}
            </button>
          </div>
        </form>

        {loading && <Loader />}

        {error && (
          <div className="alert alert-warning d-flex align-items-center gap-2" role="alert">
            <i className="bi bi-exclamation-triangle-fill" />
            <span>{error}</span>
          </div>
        )}

        {shipment && (
          <div className="rf-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 border-bottom">
              <div>
                <div className="text-muted small">Tracking Number</div>
                <h4 className="fw-bold text-primary mb-0">{shipment.trackingId}</h4>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-light text-dark border text-capitalize">{shipment.serviceType?.replace(/_/g, ' ')}</span>
                <StatusBadge status={shipment.status} />
              </div>
            </div>

            <div className="row g-3 my-3">
              <div className="col-md-4">
                <div className="p-3 rounded-3 bg-light h-100">
                  <div className="text-muted small mb-1"><i className="bi bi-geo-alt me-1 text-primary" />Origin</div>
                  <div className="fw-semibold small">{shipment.pickupAddress}</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="p-3 rounded-3 bg-light h-100">
                  <div className="text-muted small mb-1"><i className="bi bi-flag me-1 text-success" />Destination</div>
                  <div className="fw-semibold small">{shipment.deliveryAddress}</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="p-3 rounded-3 bg-light h-100">
                  <div className="text-muted small mb-1"><i className="bi bi-building me-1 text-info" />Carrier &amp; Location</div>
                  <div className="fw-semibold small">{shipment.provider?.companyName || 'Open Network Assignment'}</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    Current: {shipment.currentLocation || 'Origin Facility'}
                  </div>
                </div>
              </div>
            </div>

            <ShipmentRouteOverview pickup={shipment.pickupAddress} currentLocation={shipment.currentLocation} delivery={shipment.deliveryAddress} />
            <ShipmentTimeline status={shipment.status} timeline={shipment.timeline} />

            <div className="mt-4 pt-3 border-top d-flex justify-content-between align-items-center flex-wrap gap-2 small text-muted">
              <span>Weight: <strong>{shipment.weightKg} kg</strong></span>
              <span>
                Est. Delivery:{' '}
                <strong>
                  {shipment.deliveredDate
                    ? `Delivered on ${new Date(shipment.deliveredDate).toLocaleDateString()}`
                    : shipment.estimatedDeliveryDate
                    ? new Date(shipment.estimatedDeliveryDate).toLocaleDateString()
                    : 'Pending schedule'}
                </strong>
              </span>
              <Link to="/login" className="text-primary fw-semibold text-decoration-none">
                Sign in to manage shipments <i className="bi bi-arrow-right" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
