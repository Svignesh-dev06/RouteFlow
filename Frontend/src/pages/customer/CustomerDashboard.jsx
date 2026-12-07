import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getCustomerDashboard } from '../../services/customerPortalService';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import DashboardWelcome from '../../components/common/DashboardWelcome';
import { ShipmentTrendChart, DonutBreakdownChart } from '../../components/charts/Charts';
import errorMessage from '../../services/errorMessage';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getCustomerDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load customer dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const { kpis, statusBreakdown, monthlyTrend, recentShipments, customer } = data;

  return (
    <>
      <DashboardWelcome userName={user?.name} role={user?.role} />
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <h4 className="mb-1">Welcome, {customer?.name}</h4>
        </div>
        <div className="d-flex gap-2">
          <Link to="/customer/tracking" className="btn btn-outline-primary btn-sm">
            <i className="bi bi-radar me-1" />Track Package
          </Link>
          <Link to="/customer/book-shipment" className="btn btn-primary btn-sm">
            <i className="bi bi-plus-lg me-1" />Book Shipment
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <KpiCard title="Total Shipments" value={kpis.totalShipments} icon="bi-box-seam-fill" colorClass="text-primary" bgClass="bg-primary-subtle" sub={`${kpis.pendingShipments} pending`} />
        <KpiCard title="Active In Transit" value={kpis.activeShipments} icon="bi-truck" colorClass="text-info" bgClass="bg-info-subtle" sub="Includes accepted & out for delivery" />
        <KpiCard title="Delivered" value={kpis.deliveredShipments} icon="bi-check-circle-fill" colorClass="text-success" bgClass="bg-success-subtle" sub={`${kpis.savedAddressesCount} saved addresses`} />
        <KpiCard title="Estimated Spend" value={`₹${kpis.totalSpent.toLocaleString()}`} icon="bi-wallet2" colorClass="text-warning" bgClass="bg-warning-subtle" sub={`${kpis.openTicketsCount} open support tickets`} />
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">6-Month Shipment Activity</h6>
            <ShipmentTrendChart data={monthlyTrend} primaryLabel="Booked" secondaryLabel="Delivered" />
          </div>
        </div>
        <div className="col-lg-5">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Status Distribution</h6>
            <DonutBreakdownChart
              centerLabel="Shipments"
              items={[
                { label: 'Pending', value: statusBreakdown.pending, color: '#f59e0b' },
                { label: 'Accepted / Picked Up', value: statusBreakdown.accepted + statusBreakdown.picked_up, color: '#06b6d4' },
                { label: 'In Transit / OFD', value: statusBreakdown.in_transit + statusBreakdown.out_for_delivery, color: 'var(--primary)' },
                { label: 'Delivered', value: statusBreakdown.delivered, color: '#10b981' },
                { label: 'Cancelled / Rejected', value: statusBreakdown.cancelled + statusBreakdown.rejected, color: '#ef4444' },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">Recent Shipments</strong>
          <Link to="/customer/shipments" className="btn btn-sm btn-link text-decoration-none p-0">View All</Link>
        </div>
        <div className="table-responsive">
          {recentShipments.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-box-seam d-block" />
              <p className="mb-2">You have not booked any shipments yet.</p>
              <Link to="/customer/book-shipment" className="btn btn-primary btn-sm">Book Your First Shipment</Link>
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Route</th>
                  <th>Provider</th>
                  <th>Status</th>
                  <th>Est. Cost</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentShipments.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary fw-semibold">{s.trackingId}</code></td>
                    <td>
                      <div className="small text-truncate" style={{ maxWidth: 260 }}>{s.pickupAddress}</div>
                      <div className="small text-muted text-truncate" style={{ maxWidth: 260 }}>→ {s.deliveryAddress}</div>
                    </td>
                    <td className="small">{s.provider?.companyName || <span className="text-muted">Open Carrier</span>}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="small fw-semibold">₹{s.estimatedCost || 0}</td>
                    <td>
                      <Link to={`/customer/shipments/${s._id}`} className="btn btn-outline-primary action-btn">Details</Link>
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
