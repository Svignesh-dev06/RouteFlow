import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getDriverDashboard, updateDriverTripStatus } from '../../services/driverPortalService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import DashboardWelcome from '../../components/common/DashboardWelcome';
import errorMessage from '../../services/errorMessage';

export default function DriverDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    getDriverDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load driver dashboard.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getDriverDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load driver dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  const handleQuickAction = async (tripId, nextStatus, note) => {
    setBusy(true);
    setError('');
    try {
      await updateDriverTripStatus(tripId, { status: nextStatus, note });
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to update trip status.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState text="Loading your driver schedule..." />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;

  const { driver, kpis, activeTrip, recentTrips } = data;

  return (
    <>
      <DashboardWelcome userName={driver?.name || user?.name} role={user?.role} />
      <PageHeader
        eyebrow="Driver Operations"
        title={`Hello, ${driver.name}`}
        subtitle={`License ${driver.licenseNumber} · Current availability: ${driver.availability.replace(/_/g, ' ')}`}
        actions={
          <Link to="/driver/trips" className="btn btn-primary btn-sm">
            <i className="bi bi-truck me-1" />All Trips ({kpis.totalAssigned})
          </Link>
        }
      />
      <ErrorState message={error} />

      <div className="row g-3 mb-4">
        <StatCard title="Active Trips" value={kpis.activeTrips} icon="bi-truck" colorClass="text-primary" bgClass="bg-primary-subtle" sub={`${kpis.pendingPickups} awaiting pickup`} colClass="col-6 col-lg-3" />
        <StatCard title="Pending Pickups" value={kpis.pendingPickups} icon="bi-box-seam" colorClass="text-warning" bgClass="bg-warning-subtle" colClass="col-6 col-lg-3" />
        <StatCard title="Completed" value={kpis.completedTrips} icon="bi-check-circle" colorClass="text-success" bgClass="bg-success-subtle" colClass="col-6 col-lg-3" />
        <StatCard title="Total Assigned" value={kpis.totalAssigned} icon="bi-clipboard-check" colorClass="text-info" bgClass="bg-info-subtle" colClass="col-6 col-lg-3" />
      </div>

      {activeTrip && (
        <div className="rf-card p-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 pb-3 border-bottom mb-3">
            <div>
              <span className="text-uppercase fw-bold small text-primary">Current Active Assignment</span>
              <h5 className="fw-bold mb-0 mt-1">{activeTrip.trackingId}</h5>
            </div>
            <StatusBadge status={activeTrip.status} />
          </div>

          <div className="row g-3 mb-3 small">
            <div className="col-md-4">
              <div className="text-muted">Pickup</div>
              <div className="fw-semibold">{activeTrip.pickupAddress}</div>
            </div>
            <div className="col-md-4">
              <div className="text-muted">Destination</div>
              <div className="fw-semibold">{activeTrip.deliveryAddress}</div>
            </div>
            <div className="col-md-4">
              <div className="text-muted">Vehicle</div>
              <div className="fw-semibold">
                {activeTrip.vehicle ? `${activeTrip.vehicle.registrationNumber} (${activeTrip.vehicle.type})` : 'Not assigned'}
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {activeTrip.status === 'accepted' && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => handleQuickAction(activeTrip._id, 'picked_up', 'Pickup confirmed by driver')}>
                <i className="bi bi-box-seam me-1" />Confirm Pickup
              </button>
            )}
            {activeTrip.status === 'picked_up' && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => handleQuickAction(activeTrip._id, 'in_transit', 'Trip started')}>
                <i className="bi bi-play-fill me-1" />Start Trip
              </button>
            )}
            {activeTrip.status === 'in_transit' && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => handleQuickAction(activeTrip._id, 'out_for_delivery', 'Arrived at local hub / out for delivery')}>
                <i className="bi bi-geo-alt me-1" />Out for Delivery
              </button>
            )}
            <Link to={`/driver/trips/${activeTrip._id}`} className="btn btn-outline-primary">
              Open Trip Console
            </Link>
          </div>
        </div>
      )}

      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">Recent Assigned Trips</strong>
          <Link to="/driver/trips" className="small text-decoration-none">View All</Link>
        </div>
        <div className="table-responsive">
          {recentTrips.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-truck" />
              No trips assigned to you yet.
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentTrips.map((t) => (
                  <tr key={t._id}>
                    <td><code className="text-primary fw-semibold">{t.trackingId}</code></td>
                    <td className="small">
                      <div className="text-truncate" style={{ maxWidth: 260 }}>{t.pickupAddress}</div>
                      <div className="text-muted text-truncate" style={{ maxWidth: 260 }}>→ {t.deliveryAddress}</div>
                    </td>
                    <td><StatusBadge status={t.status} /></td>
                    <td>
                      <Link to={`/driver/trips/${t._id}`} className="btn btn-outline-primary action-btn">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
