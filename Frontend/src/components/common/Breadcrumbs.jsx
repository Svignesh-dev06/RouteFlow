import { Link, useLocation } from 'react-router-dom';

const LABEL_MAP = {
  customer: 'Customer Portal',
  provider: 'Provider Portal',
  admin: 'Admin Portal',
  dashboard: 'Dashboard',
  'book-shipment': 'Book Shipment',
  shipments: 'Shipments',
  tracking: 'Track Shipment',
  addresses: 'Saved Addresses',
  profile: 'Profile',
  support: 'Support',
  requests: 'Incoming Requests',
  drivers: 'Drivers',
  vehicles: 'Vehicles',
  routes: 'Routes',
  analytics: 'Analytics',
  settings: 'Settings',
  customers: 'Customers',
  providers: 'Providers',
  reports: 'Reports',
};

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  return (
    <nav aria-label="breadcrumb" className="mb-3">
      <ol className="breadcrumb mb-0 small">
        {segments.map((seg, idx) => {
          const to = '/' + segments.slice(0, idx + 1).join('/');
          const isLast = idx === segments.length - 1;
          const label = LABEL_MAP[seg] || (seg.length === 24 ? 'Details' : seg);
          return (
            <li key={to} className={`breadcrumb-item${isLast ? ' active fw-semibold text-dark' : ''}`}>
              {isLast || idx === 0 ? (
                <span>{label}</span>
              ) : (
                <Link to={to} className="text-decoration-none text-muted">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
