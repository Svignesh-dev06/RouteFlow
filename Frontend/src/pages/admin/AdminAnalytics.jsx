import { useEffect, useState } from 'react';
import { getAdminAnalytics } from '../../services/adminService';
import KpiCard from '../../components/common/KpiCard';
import Loader from '../../components/common/Loader';
import { ShipmentTrendChart, DonutBreakdownChart } from '../../components/charts/Charts';
import errorMessage from '../../services/errorMessage';

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminAnalytics()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load analytics.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const { totals, serviceBreakdown, monthlySeries, providerLeaderboard } = data;
  const deliveryRate = totals.shipments > 0 ? Math.round((totals.delivered / totals.shipments) * 100) : 0;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Platform Analytics</h4>
        <p className="text-muted small mb-0">Macro shipment velocity, carrier performance leaderboard, and service mix.</p>
      </div>

      <div className="row g-3 mb-4">
        <KpiCard title="Total Shipments" value={totals.shipments} icon="bi-box-seam" colorClass="text-primary" bgClass="bg-primary-subtle" sub={`${deliveryRate}% delivered`} />
        <KpiCard title="Approved Providers" value={`${totals.approvedProviders} / ${totals.providers}`} icon="bi-building-check" colorClass="text-success" bgClass="bg-success-subtle" sub="Verified organizations" />
        <KpiCard title="Total Fleet Drivers" value={totals.drivers} icon="bi-person-badge" colorClass="text-info" bgClass="bg-info-subtle" sub="Across all carriers" />
        <KpiCard title="Total Fleet Vehicles" value={totals.vehicles} icon="bi-truck" colorClass="text-warning" bgClass="bg-warning-subtle" sub="Platform capacity" />
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Monthly Shipments vs Completed</h6>
            <ShipmentTrendChart data={monthlySeries} primaryLabel="Total Shipments" secondaryLabel="Delivered" />
          </div>
        </div>
        <div className="col-lg-5">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Service Category Share</h6>
            <DonutBreakdownChart
              centerLabel="Shipments"
              items={[
                { label: 'Standard', value: serviceBreakdown.standard, color: 'var(--primary)' },
                { label: 'Express', value: serviceBreakdown.express, color: '#f59e0b' },
                { label: 'Freight', value: serviceBreakdown.freight, color: '#10b981' },
                { label: 'Cold Chain', value: serviceBreakdown.cold_chain, color: '#06b6d4' },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="table-card card">
        <div className="card-header"><strong className="small">Provider Performance Leaderboard</strong></div>
        <div className="table-responsive">
          {providerLeaderboard.length === 0 ? (
            <div className="empty-state py-4">No provider shipment data available yet.</div>
          ) : (
            <table className="table table-hover mb-0">
              <thead><tr><th>Provider</th><th>Handled Shipments</th><th>Delivered</th><th>Completion Rate</th><th>Gross Value</th></tr></thead>
              <tbody>
                {providerLeaderboard.map((p) => {
                  const rate = p.total > 0 ? Math.round((p.delivered / p.total) * 100) : 0;
                  return (
                    <tr key={p.companyName}>
                      <td className="fw-semibold">{p.companyName}</td>
                      <td>{p.total}</td>
                      <td>{p.delivered}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div className="progress flex-grow-1" style={{ height: 6, maxWidth: 120 }}>
                            <div className="progress-bar bg-success" style={{ width: `${rate}%` }} />
                          </div>
                          <span className="small fw-semibold">{rate}%</span>
                        </div>
                      </td>
                      <td className="fw-semibold text-primary">₹{Math.round(p.revenue).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
