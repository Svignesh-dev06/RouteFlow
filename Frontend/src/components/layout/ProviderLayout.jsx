import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import PortalLayout from './PortalLayout';
import { useAuth } from '../../context/useAuth';

const PROVIDER_NAV = [
  { to: '/provider/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { section: 'Operations' },
  { to: '/provider/requests', icon: 'bi-inbox', label: 'Shipment Requests' },
  { to: '/provider/shipments', icon: 'bi-box-seam', label: 'Assigned Shipments' },
  { to: '/provider/history', icon: 'bi-clock-history', label: 'Shipment History' },
  { to: '/provider/live-tracking', icon: 'bi-map', label: 'Live Tracking' },
  { to: '/provider/routes', icon: 'bi-signpost-split', label: 'Routes' },
  { section: 'Fleet Management' },
  { to: '/provider/drivers', icon: 'bi-person-vcard', label: 'Drivers' },
  { to: '/provider/vehicles', icon: 'bi-truck', label: 'Vehicles' },
  { section: 'Insights & Company' },
  { to: '/provider/analytics', icon: 'bi-graph-up-arrow', label: 'Analytics' },
  { to: '/provider/profile', icon: 'bi-building', label: 'Company Profile' },
  { to: '/provider/settings', icon: 'bi-gear', label: 'Settings' },
];

const TITLES = {
  '/provider/dashboard': 'Provider Dashboard',
  '/provider/requests': 'Incoming Shipment Requests',
  '/provider/shipments': 'Assigned Shipments',
  '/provider/history': 'Shipment History',
  '/provider/live-tracking': 'Live Shipment Tracking',
  '/provider/drivers': 'Fleet Drivers',
  '/provider/vehicles': 'Fleet Vehicles',
  '/provider/routes': 'Logistics Routes',
  '/provider/analytics': 'Delivery Analytics',
  '/provider/profile': 'Provider Profile',
  '/provider/settings': 'Provider Settings',
};

export default function ProviderLayout() {
  const { provider, refreshMe } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const isApproved = provider?.status === 'approved';
  const allowWithoutApproval = pathname === '/provider/profile' || pathname === '/provider/settings';

  return (
    <PortalLayout
      portalLabel={provider?.companyName || 'Logistics Provider'}
      navItems={PROVIDER_NAV}
      routeTitles={TITLES}
      searchPlaceholder="Search shipment ID..."
      onSearchSubmit={(q) => navigate(`/provider/shipments?q=${encodeURIComponent(q)}`)}
      profilePath="/provider/profile"
      settingsPath="/provider/settings"
    >
      {!isApproved && !allowWithoutApproval ? (
        <div className="rf-card p-4 p-md-5 text-center mx-auto" style={{ maxWidth: 680 }}>
          <div className="mb-3">
            <span
              className={`d-inline-flex align-items-center justify-content-center rounded-circle ${
                provider?.status === 'rejected' || provider?.status === 'suspended'
                  ? 'bg-danger-subtle text-danger'
                  : 'bg-warning-subtle text-warning-emphasis'
              }`}
              style={{ width: 72, height: 72, fontSize: '2rem' }}
            >
              <i className={`bi ${provider?.status === 'rejected' ? 'bi-x-circle' : 'bi-hourglass-split'}`} />
            </span>
          </div>
          <h4 className="fw-bold mb-2">
            {provider?.status === 'pending' && 'Provider Account Pending Approval'}
            {provider?.status === 'rejected' && 'Provider Application Rejected'}
            {provider?.status === 'suspended' && 'Provider Account Suspended'}
            {!provider && 'Provider Profile Incomplete'}
          </h4>
          <p className="text-muted mb-4">
            {provider?.status === 'pending' &&
              'Thank you for registering with RouteFlow. Our platform administrator is reviewing your company details and fleet credentials. Operational modules (requests, shipments, drivers, vehicles, routes, analytics) will unlock automatically once approved.'}
            {provider?.status === 'rejected' &&
              `Your application could not be approved at this time. Reason: ${provider.rejectionReason || 'Verification criteria not met.'}`}
            {provider?.status === 'suspended' &&
              `Your operational access is currently suspended. Reason: ${provider.rejectionReason || 'Contact platform administration.'}`}
          </p>
          <div className="d-flex justify-content-center gap-2 flex-wrap">
            <Link className="btn btn-primary" to="/provider/profile">
              <i className="bi bi-building me-2" />Review Company Profile
            </Link>
            <button className="btn btn-outline-secondary" onClick={refreshMe}>
              <i className="bi bi-arrow-clockwise me-2" />Check Approval Status
            </button>
          </div>
        </div>
      ) : (
        <Outlet />
      )}
    </PortalLayout>
  );
}
