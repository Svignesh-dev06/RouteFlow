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
  const [loading, setLoading] = useState(!!paramId);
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
    <section className="py-5" style={{ minHeight: '75vh' }}>
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="text-center mb-4">
          <span className="section-eyebrow">Live Shipment Tracker</span>
          <h2 className="fw-bold">Track Your RouteFlow Shipment</h2>
          <p className="text-muted">Enter your tracking ID (e.g. <code>RF-...</code>) to inspect verified status milestones.</p>
        </div>

        <form onSubmit={handleSubmit} className="rf-card p-3 mb-4">
          <div className="input-group">
            <span className="input-group-text border-end-0 text-primary">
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
            <button type="submit" className="btn btn-primary px-4" disabled={loading}>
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
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 border-bottom mb-3">
              <div>
                <div className="text-muted small">Tracking Number</div>
                <h4 className="fw-bold text-primary mb-0">{shipment.trackingId}</h4>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className="badge border text-capitalize" style={{ background: 'var(--color-surface-subtle)', color: 'var(--color-text)' }}>
                  {shipment.serviceType?.replace(/_/g, ' ')}
                </span>
                <StatusBadge status={shipment.status} />
              </div>
            </div>

            <div className="mb-4">
              <ShipmentRouteOverview
                pickup={shipment.pickupAddress}
                currentLocation={shipment.currentLocation}
                delivery={shipment.deliveryAddress}
              />
            </div>

            <ShipmentTimeline status={shipment.status} timeline={shipment.timeline} />

            <div className="mt-4 pt-3 border-top d-flex justify-content-between align-items-center flex-wrap gap-2 small text-muted">
              <span>Carrier: <strong>{shipment.provider?.companyName || 'Open Network Assignment'}</strong></span>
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
                Sign in to portal <i className="bi bi-arrow-right" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
