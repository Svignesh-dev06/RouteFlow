import { useNavigate } from 'react-router-dom';
import PortalLayout from './PortalLayout';

const ADMIN_NAV = [
  { to: '/admin/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { section: 'Platform Directory' },
  { to: '/admin/providers', icon: 'bi-building-check', label: 'Logistics Providers' },
  { to: '/admin/customers', icon: 'bi-people', label: 'Customers' },
  { section: 'Operations & Fleet' },
  { to: '/admin/shipments', icon: 'bi-box-seam', label: 'All Shipments' },
  { to: '/admin/live-tracking', icon: 'bi-map', label: 'Live Tracking' },
  { to: '/admin/drivers', icon: 'bi-person-badge', label: 'All Drivers' },
  { to: '/admin/vehicles', icon: 'bi-truck', label: 'All Vehicles' },
  { to: '/admin/routes', icon: 'bi-signpost-split', label: 'All Routes' },
  { section: 'Governance' },
  { to: '/admin/analytics', icon: 'bi-bar-chart-line', label: 'Analytics' },
  { to: '/admin/reports', icon: 'bi-file-earmark-spreadsheet', label: 'Reports & Support' },
  { to: '/admin/settings', icon: 'bi-sliders', label: 'Platform Settings' },
  { to: '/admin/appearance', icon: 'bi-palette', label: 'Appearance' },
];

const TITLES = {
  '/admin/dashboard': 'Platform Admin Dashboard',
  '/admin/customers': 'Customer Management',
  '/admin/providers': 'Provider Management & Approvals',
  '/admin/shipments': 'Platform Shipments',
  '/admin/live-tracking': 'Platform Live Tracking',
  '/admin/drivers': 'Platform Drivers',
  '/admin/vehicles': 'Platform Vehicles',
  '/admin/routes': 'Platform Routes',
  '/admin/analytics': 'Platform Analytics',
  '/admin/reports': 'Reports, Tickets & Inquiries',
  '/admin/settings': 'Platform Settings',
  '/admin/appearance': 'Appearance',
};

export default function AdminLayout() {
  const navigate = useNavigate();

  return (
    <PortalLayout
      portalLabel="Platform Admin"
      navItems={ADMIN_NAV}
      routeTitles={TITLES}
      searchPlaceholder="Search shipments..."
      onSearchSubmit={(q) => navigate(`/admin/shipments?q=${encodeURIComponent(q)}`)}
      profilePath="/admin/settings"
      settingsPath="/admin/appearance"
    />
  );
}
