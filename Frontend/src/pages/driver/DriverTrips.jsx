import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDriverTrips } from '../../services/driverPortalService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import errorMessage from '../../services/errorMessage';

export default function DriverTrips() {
  const [trips, setTrips] = useState([]);
  const [scope, setScope] = useState('active');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getDriverTrips({ scope: scope === 'all' ? undefined : scope })
      .then(({ data }) => { if (active) setTrips(data.data || []); })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load assigned trips.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope]);

  const filtered = trips.filter((t) =>
    [t.trackingId, t.pickupAddress, t.deliveryAddress, t.customer?.name]
      .some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <>
      <PageHeader
        eyebrow="Dispatch Schedule"
        title="Assigned Trips"
        subtitle="Open any trip to confirm pickup, post transit checkpoints, or upload proof of delivery."
      />

      <ErrorState message={error} />

      <div className="rf-card p-3 mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="btn-group btn-group-sm" role="group" aria-label="Trip scope">
          {[
            { id: 'active', label: 'Active' },
            { id: 'completed', label: 'Completed' },
            { id: 'all', label: 'All Trips' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`btn ${scope === tab.id ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setScope(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search tracking ID or city..." />
      </div>

      {loading ? (
        <LoadingState text="Loading trips..." />
      ) : filtered.length === 0 ? (
        <div className="rf-card">
          <EmptyState icon="bi-truck" title="No trips found" message="Assigned trips matching your filter will appear here." />
        </div>
      ) : (
        <div className="row g-3">
          {filtered.map((t) => (
            <div className="col-md-6" key={t._id}>
              <div className="rf-card p-3 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <code className="text-primary fw-bold">{t.trackingId}</code>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="small mb-2">
                    <div><strong className="text-muted">From:</strong> {t.pickupAddress}</div>
                    <div><strong className="text-muted">To:</strong> {t.deliveryAddress}</div>
                  </div>
                  <div className="small text-muted mb-3">
                    <span><i className="bi bi-truck me-1" />{t.vehicle?.registrationNumber || 'No vehicle'}</span>
                    <span className="ms-3"><i className="bi bi-box me-1" />{t.weightKg} kg</span>
                  </div>
                </div>
                <div className="pt-2 border-top d-flex justify-content-between align-items-center">
                  <span className="small text-muted">{t.customer?.name || 'Customer'}</span>
                  <Link to={`/driver/trips/${t._id}`} className="btn btn-primary btn-sm">
                    Manage Trip <i className="bi bi-arrow-right ms-1" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
