import { useEffect, useState } from 'react';
import { getProviderAnalytics } from '../../services/providerPortalService';
import KpiCard from '../../components/common/KpiCard';
import Loader from '../../components/common/Loader';
import { ShipmentTrendChart, DonutBreakdownChart } from '../../components/charts/Charts';
import errorMessage from '../../services/errorMessage';

export default function ProviderAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProviderAnalytics()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load analytics.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const { summary, serviceBreakdown, statusBreakdown, monthlySeries } = data;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Delivery Performance &amp; Analytics</h4>
        <p className="text-muted small mb-0">Track shipment throughput, transit speed, and fleet utilization.</p>
      </div>

      <div className="row g-3 mb-4">
        <KpiCard title="Total Fulfilled / Handled" value={summary.totalShipments} icon="bi-box-seam" colorClass="text-primary" bgClass="bg-primary-subtle" sub={`${summary.delivered} completed`} />
        <KpiCard title="Total Cargo Weight" value={`${summary.totalWeightKg} kg`} icon="bi-speedometer" colorClass="text-info" bgClass="bg-info-subtle" sub="Cumulative tonnage" />
        <KpiCard title="Avg Transit Time" value={summary.avgTransitHours ? `${summary.avgTransitHours} hrs` : '—'} icon="bi-clock-history" colorClass="text-warning" bgClass="bg-warning-subtle" sub="Across delivered orders" />
        <KpiCard title="Total Est. Earnings" value={`₹${summary.totalRevenue.toLocaleString()}`} icon="bi-graph-up-arrow" colorClass="text-success" bgClass="bg-success-subtle" sub={`${summary.activeDrivers} drivers, ${summary.activeVehicles} vehicles`} />
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Monthly Volume vs Delivered</h6>
            <ShipmentTrendChart data={monthlySeries} primaryLabel="Total Assigned" secondaryLabel="Delivered" />
          </div>
        </div>
        <div className="col-lg-5">
          <div className="rf-card p-4 h-100">
            <h6 className="fw-bold mb-3">Service Type Mix</h6>
            <DonutBreakdownChart
              centerLabel="Orders"
              items={[
                { label: 'Standard', value: serviceBreakdown.standard, color: 'var(--primary)' },
                { label: 'Express', value: serviceBreakdown.express, color: '#f59e0b' },
                { label: 'Freight', value: serviceBreakdown.freight, color: '#10b981' },
                { label: 'Cold Chain', value: serviceBreakdown.cold_chain, color: '#06b6d4' },
              ]}
            />
            <hr />
            <div className="small text-muted d-flex justify-content-between">
              <span>Active Routes: <strong>{summary.activeRoutes}</strong></span>
              <span>In Transit Now: <strong>{statusBreakdown.in_transit + statusBreakdown.out_for_delivery}</strong></span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
