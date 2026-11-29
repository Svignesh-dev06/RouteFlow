import { useEffect, useState } from 'react';
import { getDashboardStats } from '../services/dashboardService';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';

const StatCard = ({ title, value, icon, colorClass, bgClass, sub }) => (
  <div className="col-sm-6 col-xl-3">
    <div className="card stat-card h-100">
      <div className="card-body d-flex align-items-center gap-3">
        <div className={`stat-icon ${bgClass}`}>
          <i className={`bi ${icon} ${colorClass}`} />
        </div>
        <div>
          <div className="text-muted small">{title}</div>
          <div className="fs-4 fw-bold">{value ?? '—'}</div>
          {sub && <div className="text-muted" style={{ fontSize: '0.72rem' }}>{sub}</div>}
        </div>
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboardStats()
      .then(({ data }) => setStats(data.data))
      .catch((error) => setError(errorMessage(error, 'Failed to load dashboard data.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger" role="alert">{error}</div>;

  const { shipments, drivers, vehicles } = stats;
  const activeShipments = (shipments.pending || 0) + (shipments.picked_up || 0) + (shipments.in_transit || 0);

  return (
    <>
      <div className="page-header">
        <h4>Welcome back 👋</h4>
        <p className="text-muted small mb-0">Here's what's happening with your fleet today.</p>
      </div>

      {/* KPI Cards */}
      <div className="row g-3 mb-4">
        <StatCard title="Total Customers" value={stats.totalCustomers} icon="bi-people-fill" colorClass="text-primary" bgClass="bg-primary-subtle" />
        <StatCard title="Total Drivers" value={stats.totalDrivers} icon="bi-person-badge-fill" colorClass="text-success" bgClass="bg-success-subtle" sub={`${drivers.available} available`} />
        <StatCard title="Total Vehicles" value={stats.totalVehicles} icon="bi-truck" colorClass="text-warning" bgClass="bg-warning-subtle" sub={`${vehicles.active} active`} />
        <StatCard title="Active Shipments" value={activeShipments} icon="bi-box-seam-fill" colorClass="text-info" bgClass="bg-info-subtle" sub={`${shipments.delivered} delivered`} />
      </div>

      {/* Shipment breakdown */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="table-card card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong className="small">Shipment Status</strong>
            </div>
            <div className="card-body">
              {[
                { label: 'Pending', value: shipments.pending, color: 'warning' },
                { label: 'Picked Up', value: shipments.picked_up, color: 'info' },
                { label: 'In Transit', value: shipments.in_transit, color: 'primary' },
                { label: 'Delivered', value: shipments.delivered, color: 'success' },
                { label: 'Cancelled', value: shipments.cancelled, color: 'danger' },
              ].map((s) => (
                <div key={s.label} className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small">{s.label}</span>
                  <span className={`badge bg-${s.color}`}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="table-card card h-100">
            <div className="card-header"><strong className="small">Fleet Overview</strong></div>
            <div className="card-body">
              <p className="text-muted small fw-semibold mb-2">Drivers</p>
              {[
                { label: 'Available', value: drivers.available, color: 'success' },
                { label: 'On Trip', value: drivers.on_trip, color: 'primary' },
                { label: 'Off Duty', value: drivers.off_duty, color: 'secondary' },
              ].map((s) => (
                <div key={s.label} className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small">{s.label}</span>
                  <span className={`badge bg-${s.color}`}>{s.value}</span>
                </div>
              ))}
              <hr />
              <p className="text-muted small fw-semibold mb-2">Vehicles</p>
              {[
                { label: 'Active', value: vehicles.active, color: 'success' },
                { label: 'In Maintenance', value: vehicles.in_maintenance, color: 'warning' },
                { label: 'Retired', value: vehicles.retired, color: 'secondary' },
              ].map((s) => (
                <div key={s.label} className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small">{s.label}</span>
                  <span className={`badge bg-${s.color}`}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
