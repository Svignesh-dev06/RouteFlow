import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getProviderDashboard } from '../../services/providerPortalService';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import DashboardWelcome from '../../components/common/DashboardWelcome';
import { ShipmentTrendChart, DonutBreakdownChart } from '../../components/charts/Charts';
import errorMessage from '../../services/errorMessage';

export default function ProviderDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProviderDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load provider dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const { kpis, statusBreakdown, fleetSummary, monthlyTrend, recentShipments, provider } = data;

  return (
    <>
      <DashboardWelcome userName={user?.name || provider.contactName} role={user?.role} />
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-1">{provider.companyName} Operations</h4>
        </div>
        <div className="d-flex gap-2">
          <Link to="/provider/requests" className="btn btn-outline-primary btn-sm">
            <i className="bi bi-inbox me-1" />Requests ({kpis.pendingRequests})
          </Link>
          <Link to="/provider/shipments" className="btn btn-primary btn-sm">
            <i className="bi bi-truck me-1" />Manage Shipments
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <KpiCard title="Pending Requests" value={kpis.pendingRequests} icon="bi-inbox-fill" colorClass="text-warning" bgClass="bg-warning-subtle" sub="Awaiting acceptance" />
        <KpiCard title="Active Shipments" value={kpis.activeShipments} icon="bi-box-seam-fill" colorClass="text-primary" bgClass="bg-primary-subtle" sub={`${kpis.deliveredShipments} delivered`} />
        <KpiCard title="Fleet Readiness" value={`${kpis.availableDrivers} / ${kpis.totalDrivers} Drivers`} icon="bi-person-vcard-fill" colorClass="text-success" bgClass="bg-success-subtle" sub={`${kpis.activeVehicles}/${kpis.totalVehicles} vehicles active`} />
        <KpiCard title="Estimated Revenue" value={`₹${kpis.estimatedRevenue.toLocaleString()}`} icon="bi-currency-rupee" colorClass="text-info" bgClass="bg-info-subtle" sub={`${kpis.deliverySuccessRate}% completion rate`} />
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">6-Month Delivery Volume</h6>
            <ShipmentTrendChart data={monthlyTrend} primaryLabel="Assigned" secondaryLabel="Delivered" />
          </div>
        </div>
        <div className="col-lg-5">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Shipment Breakdown</h6>
            <DonutBreakdownChart
              centerLabel="Assigned"
              items={[
                { label: 'Accepted', value: statusBreakdown.accepted, color: '#06b6d4' },
                { label: 'Picked Up', value: statusBreakdown.picked_up, color: '#6366f1' },
                { label: 'In Transit / OFD', value: statusBreakdown.in_transit + statusBreakdown.out_for_delivery, color: 'var(--primary)' },
                { label: 'Delivered', value: statusBreakdown.delivered, color: '#10b981' },
                { label: 'Cancelled / Rejected', value: statusBreakdown.cancelled + statusBreakdown.rejected, color: '#ef4444' },
              ]}
            />
            <hr />
            <div className="d-flex justify-content-between small text-muted">
              <span>Drivers Available: <strong className="text-success">{fleetSummary.drivers.available}</strong></span>
              <span>On Trip: <strong className="text-primary">{fleetSummary.drivers.on_trip}</strong></span>
              <span>Active Vehicles: <strong className="text-dark">{fleetSummary.vehicles.active}</strong></span>
            </div>
          </div>
        </div>
      </div>

      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">Recent Assigned Shipments</strong>
          <Link to="/provider/shipments" className="btn btn-sm btn-link text-decoration-none p-0">View All</Link>
        </div>
        <div className="table-responsive">
          {recentShipments.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-truck d-block" />
              No assigned shipments yet. Check incoming requests to accept bookings.
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Route</th>
                  <th>Driver / Vehicle</th>
                  <th>Status</th>
                  <th>Est. Value</th>
                </tr>
              </thead>
              <tbody>
                {recentShipments.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary fw-semibold">{s.trackingId}</code></td>
                    <td className="small">{s.customer?.name || '—'}</td>
                    <td className="small">
                      <div className="text-truncate" style={{ maxWidth: 240 }}>{s.pickupAddress}</div>
                      <div className="text-muted text-truncate" style={{ maxWidth: 240 }}>→ {s.deliveryAddress}</div>
                    </td>
                    <td className="small">
                      {s.driver?.name || <span className="text-muted">Unassigned</span>}
                      {s.vehicle && <div className="text-muted">{s.vehicle.registrationNumber}</div>}
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="small fw-semibold">₹{s.estimatedCost || 0}</td>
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
