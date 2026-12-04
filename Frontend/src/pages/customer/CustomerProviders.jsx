import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAvailableProviders } from '../../services/customerPortalService';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterPanel from '../../components/common/FilterPanel';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import errorMessage from '../../services/errorMessage';

const CATEGORY_PHOTOS = [
  '/images/trucks/heavy-freight-truck.webp',
  '/images/trucks/container-truck.webp',
  '/images/trucks/flatbed-cargo-truck.webp',
  '/images/vehicles/delivery-van.webp',
];

export default function CustomerProviders() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');

  useEffect(() => {
    getAvailableProviders()
      .then(({ data }) => setProviders(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load verified providers.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return providers.filter((p) => {
      const matchesQuery =
        !q ||
        [p.companyName, p.city, p.state, ...(p.serviceAreas || [])].some((v) =>
          v?.toLowerCase().includes(q)
        );
      const matchesService = !serviceFilter || (p.serviceTypes || []).includes(serviceFilter);
      return matchesQuery && matchesService;
    });
  }, [providers, search, serviceFilter]);

  if (loading) return <LoadingState text="Loading verified logistics providers..." />;

  return (
    <>
      <PageHeader
        eyebrow="Carrier Marketplace"
        title="Search Verified Providers"
        subtitle="Compare admin-approved logistics companies, base rates, and service coverage before booking or requesting a custom quote."
        actions={
          <Link to="/customer/quotations" className="btn btn-outline-primary btn-sm">
            <i className="bi bi-file-earmark-text me-1" />My Quotations
          </Link>
        }
      />

      <ErrorState message={error} />

      <div className="rf-card p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search carrier, city, or service area..."
          ariaLabel="Search logistics providers"
        />
        <FilterPanel>
          <select
            className="form-select form-select-sm"
            style={{ width: 180 }}
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter by service type"
          >
            <option value="">All Service Types</option>
            <option value="standard">Standard Ground</option>
            <option value="express">Express Priority</option>
            <option value="freight">Commercial Freight</option>
            <option value="cold_chain">Cold Chain</option>
          </select>
        </FilterPanel>
      </div>

      {filtered.length === 0 ? (
        <div className="rf-card">
          <EmptyState
            icon="bi-building"
            title="No matching logistics providers"
            message="Try clearing your search or service filter to view all approved carriers."
            action={
              (search || serviceFilter) && (
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => { setSearch(''); setServiceFilter(''); }}>
                  Reset Filters
                </button>
              )
            }
          />
        </div>
      ) : (
        <div className="row g-4">
          {filtered.map((p, idx) => (
            <div className="col-md-6 col-xl-4" key={p._id}>
              <div className="rf-card overflow-hidden h-100 d-flex flex-column">
                <ImageWithFallback
                  src={CATEGORY_PHOTOS[idx % CATEGORY_PHOTOS.length]}
                  alt={`${p.companyName} commercial transport fleet`}
                  aspectClass="rf-aspect-16x9"
                />
                <div className="p-4 flex-grow-1 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <h5 className="fw-bold mb-0">{p.companyName}</h5>
                        <small className="text-muted">
                          <i className="bi bi-geo-alt me-1" />
                          {p.city || 'Regional'}{p.state ? `, ${p.state}` : ''}
                        </small>
                      </div>
                      <span className="badge bg-primary-subtle text-primary">₹{p.baseRatePerKg}/kg</span>
                    </div>

                    <p className="text-muted small mb-3">
                      {p.description || 'Verified commercial logistics partner operating regional and national freight lanes.'}
                    </p>

                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {(p.serviceTypes || []).map((st) => (
                        <span
                          key={st}
                          className="badge border text-capitalize"
                          style={{ background: 'var(--color-surface-subtle)', color: 'var(--color-text)' }}
                        >
                          {st.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-top d-flex justify-content-between align-items-center gap-2">
                    <span className="small text-muted">
                      <i className="bi bi-truck me-1" />Fleet cap: {p.fleetCapacity || '—'}
                    </span>
                    <div className="d-flex gap-2">
                      <Link to={`/customer/quotations?provider=${p._id}`} className="btn btn-outline-primary btn-sm">
                        Quote
                      </Link>
                      <Link to={`/customer/book-shipment?provider=${p._id}`} className="btn btn-primary btn-sm">
                        Book
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
