import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { approveProvider, getAdminDashboard, rejectProvider } from '../../services/adminService';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import DashboardWelcome from '../../components/common/DashboardWelcome';
import { ShipmentTrendChart, DonutBreakdownChart } from '../../components/charts/Charts';
import errorMessage from '../../services/errorMessage';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    getAdminDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load admin dashboard.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getAdminDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load admin dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  const handleQuickApprove = async (id) => {
    setBusyId(id);
    try {
      await approveProvider(id);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to approve provider.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickReject = async (id) => {
    setBusyId(id);
    try {
      await rejectProvider(id, 'Did not meet verification criteria');
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to reject provider.'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const { kpis, statusBreakdown, monthlyTrend, pendingProviders, recentActivity } = data;

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-1">Platform Command Center</h4>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/providers" className="btn btn-outline-primary btn-sm">
            <i className="bi bi-building-check me-1" />Approvals ({kpis.pendingProviders})
          </Link>
          <Link to="/admin/reports" className="btn btn-primary btn-sm">
            <i className="bi bi-file-earmark-spreadsheet me-1" />Reports &amp; Tickets
          </Link>
        </div>
      </div>
      <DashboardWelcome userName={user?.name} role={user?.role} />

      <div className="row g-3 mb-4">
        <KpiCard title="Total Customers" value={kpis.totalCustomers} icon="bi-people-fill" colorClass="text-primary" bgClass="bg-primary-subtle" sub={`${kpis.openTicketsCount} open tickets`} />
        <KpiCard title="Logistics Providers" value={kpis.totalProviders} icon="bi-building-fill-check" colorClass="text-success" bgClass="bg-success-subtle" sub={`${kpis.approvedProviders} approved • ${kpis.pendingProviders} pending`} />
        <KpiCard title="Total Shipments" value={kpis.totalShipments} icon="bi-box-seam-fill" colorClass="text-info" bgClass="bg-info-subtle" sub={`${kpis.activeShipments} active • ${kpis.deliveredShipments} delivered`} />
        <KpiCard title="Platform Gross Value" value={`₹${kpis.platformRevenue.toLocaleString()}`} icon="bi-currency-rupee" colorClass="text-warning" bgClass="bg-warning-subtle" sub={`${kpis.totalDrivers} drivers • ${kpis.totalVehicles} vehicles`} />
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Platform Shipment Volume (6 Months)</h6>
            <ShipmentTrendChart data={monthlyTrend} primaryLabel="Total Shipments" secondaryLabel="Delivered" />
          </div>
        </div>
        <div className="col-lg-5">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Platform Status Breakdown</h6>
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

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="table-card card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong className="small">Pending Provider Approvals ({pendingProviders.length})</strong>
              <Link to="/admin/providers" className="btn btn-sm btn-link text-decoration-none p-0">Manage All</Link>
            </div>
            <div className="table-responsive">
              {pendingProviders.length === 0 ? (
                <div className="empty-state py-4"><i className="bi bi-check2-circle d-block" />All provider applications reviewed</div>
              ) : (
                <table className="table table-hover mb-0">
                  <thead><tr><th>Company</th><th>Location</th><th>Actions</th></tr></thead>
                  <tbody>
                    {pendingProviders.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <div className="fw-semibold small">{p.companyName}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{p.contactName} &bull; {p.email}</div>
                        </td>
                        <td className="small">{p.city || '—'}</td>
                        <td>
                          <div className="d-flex gap-1">
                            <button className="btn btn-success action-btn" disabled={busyId === p._id} onClick={() => handleQuickApprove(p._id)}>Approve</button>
                            <button className="btn btn-outline-danger action-btn" disabled={busyId === p._id} onClick={() => handleQuickReject(p._id)}>Reject</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="table-card card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong className="small">Recent Platform Activity</strong>
              <StatusBadge status="active" label="Live Log" />
            </div>
            <div className="card-body p-3" style={{ maxHeight: 320, overflowY: 'auto' }}>
              {recentActivity.length === 0 ? (
                <div className="empty-state py-4">No activity recorded yet.</div>
              ) : (
                <div className="d-grid gap-2">
                  {recentActivity.map((log) => (
                    <div key={log._id} className="p-2 rounded-3 bg-light d-flex justify-content-between align-items-start gap-2 small">
                      <div>
                        <span className="fw-semibold text-dark">{log.actorName}</span>{' '}
                        <span className="badge bg-secondary-subtle text-secondary text-uppercase" style={{ fontSize: '0.65rem' }}>{log.actorRole}</span>
                        <div className="text-muted">{log.details || log.action}</div>
                      </div>
                      <span className="text-muted text-nowrap" style={{ fontSize: '0.72rem' }}>
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
