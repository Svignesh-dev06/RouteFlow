import { useEffect, useState } from 'react';
import { getDriverTrips, updateDriverTripStatus } from '../../services/driverPortalService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentRouteOverview from '../../components/common/ShipmentRouteOverview';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import errorMessage from '../../services/errorMessage';

export default function DriverTracking() {
  const [trips, setTrips] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [locationText, setLocationText] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getDriverTrips({ scope: 'active' })
      .then(({ data }) => {
        const list = data.data || [];
        setTrips(list);
        if (list[0]) {
          setSelectedId(list[0]._id);
          setLocationText(list[0].currentLocation || '');
        }
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load active trips.')))
      .finally(() => setLoading(false));
  }, []);

  const activeTrip = trips.find((t) => t._id === selectedId) || trips[0] || null;

  const handleUseDeviceGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        setLocationText(`GPS (${coords})`);
      },
      () => setError('Unable to read device GPS coordinates. Enter your checkpoint city manually.')
    );
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!activeTrip || !locationText.trim()) return;
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const { data } = await updateDriverTripStatus(activeTrip._id, {
        currentLocation: locationText.trim(),
        note: note.trim() || 'Driver checkpoint broadcast',
      });
      setTrips((prev) => prev.map((t) => (t._id === activeTrip._id ? data.data : t)));
      setNote('');
      setMsg('Checkpoint location updated and broadcast.');
    } catch (err) {
      setError(errorMessage(err, 'Failed to update location.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState text="Loading active navigation..." />;

  return (
    <>
      <PageHeader
        eyebrow="Field Navigation"
        title="Navigation & Checkpoint Updates"
        subtitle="Select your active trip and transmit real checkpoint locations to dispatch and customers."
      />

      <ErrorState message={error} />
      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      {!activeTrip ? (
        <div className="rf-card">
          <EmptyState icon="bi-geo-alt" title="No active trips" message="When a provider assigns an active trip to you, navigation controls appear here." />
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="rf-card p-3">
              <label className="form-label">Select Active Trip</label>
              <select
                className="form-select mb-3"
                value={activeTrip._id}
                onChange={(e) => {
                  const found = trips.find((t) => t._id === e.target.value);
                  setSelectedId(e.target.value);
                  setLocationText(found?.currentLocation || '');
                }}
              >
                {trips.map((t) => (
                  <option key={t._id} value={t._id}>{t.trackingId} ({t.status.replace(/_/g, ' ')})</option>
                ))}
              </select>
              <div className="small d-grid gap-1">
                <div><strong>Status:</strong> <StatusBadge status={activeTrip.status} /></div>
                <div><strong>Pickup:</strong> {activeTrip.pickupAddress}</div>
                <div><strong>Delivery:</strong> {activeTrip.deliveryAddress}</div>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <div className="rf-card p-4 mb-3">
              <ShipmentRouteOverview
                pickup={activeTrip.pickupAddress}
                currentLocation={activeTrip.currentLocation}
                delivery={activeTrip.deliveryAddress}
              />
            </div>

            <form onSubmit={handleBroadcast} className="rf-card p-4">
              <h6 className="fw-bold mb-3">Update Reported Location</h6>
              <div className="mb-3">
                <label className="form-label">Current Hub / Highway / GPS Location *</label>
                <div className="input-group">
                  <input
                    className="form-control"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="Enter city, highway milestone, or capture GPS"
                    required
                  />
                  <button type="button" className="btn btn-outline-secondary" onClick={handleUseDeviceGps}>
                    <i className="bi bi-crosshair me-1" />Use Device GPS
                  </button>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label">Transit Note</label>
                <input className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Cleared checkpoint, ETA on schedule" />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Updating...' : 'Broadcast Checkpoint'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
