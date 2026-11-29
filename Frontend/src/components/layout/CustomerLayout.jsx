import { useNavigate } from 'react-router-dom';
import PortalLayout from './PortalLayout';

const CUSTOMER_NAV = [
  { to: '/customer/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { section: 'Shipments' },
  { to: '/customer/book-shipment', icon: 'bi-plus-square', label: 'Book Shipment' },
  { to: '/customer/shipments', icon: 'bi-box-seam', label: 'My Shipments' },
  { to: '/customer/tracking', icon: 'bi-radar', label: 'Track Shipment' },
  { to: '/customer/live-tracking', icon: 'bi-map', label: 'Live Tracking' },
  { section: 'Account' },
  { to: '/customer/addresses', icon: 'bi-geo-alt', label: 'Saved Addresses' },
  { to: '/customer/notifications', icon: 'bi-bell', label: 'Notifications' },
  { to: '/customer/profile', icon: 'bi-person-badge', label: 'Profile' },
  { to: '/customer/support', icon: 'bi-life-preserver', label: 'Support' },
];

const TITLES = {
  '/customer/dashboard': 'Customer Dashboard',
  '/customer/book-shipment': 'Book a Shipment',
  '/customer/shipments': 'My Shipments',
  '/customer/tracking': 'Shipment Tracking',
  '/customer/live-tracking': 'Live Shipment Tracking',
  '/customer/addresses': 'Saved Addresses',
  '/customer/notifications': 'Notifications',
  '/customer/profile': 'Customer Profile',
  '/customer/support': 'Customer Support',
};

export default function CustomerLayout() {
  const navigate = useNavigate();

  return (
    <PortalLayout
      portalLabel="Customer Portal"
      navItems={CUSTOMER_NAV}
      routeTitles={TITLES}
      searchPlaceholder="Track ID (e.g. RF-...)"
      onSearchSubmit={(q) => navigate(`/customer/tracking?id=${encodeURIComponent(q)}`)}
      profilePath="/customer/profile"
      settingsPath="/customer/addresses"
    />
  );
}
