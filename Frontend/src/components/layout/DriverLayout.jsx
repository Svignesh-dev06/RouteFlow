import { NavLink } from 'react-router-dom';
import PortalLayout from './PortalLayout';

const DRIVER_NAV = [
  { to: '/driver/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { section: 'Trips & Dispatch' },
  { to: '/driver/trips', icon: 'bi-truck', label: 'Assigned Trips' },
  { to: '/driver/tracking', icon: 'bi-geo-alt', label: 'Navigation & GPS' },
  { section: 'Account' },
  { to: '/driver/profile', icon: 'bi-person-badge', label: 'Driver Profile' },
  { to: '/driver/appearance', icon: 'bi-palette', label: 'Appearance' },
];

const TITLES = {
  '/driver/dashboard': 'Driver Operations',
  '/driver/trips': 'Assigned Trips',
  '/driver/tracking': 'Navigation & Live Updates',
  '/driver/profile': 'Driver Profile',
  '/driver/appearance': 'Appearance',
};

const MOBILE_NAV = (
  <nav className="driver-mobile-nav" aria-label="Driver quick navigation">
    <NavLink to="/driver/dashboard">
      <i className="bi bi-speedometer2 fs-5" />
      <span>Home</span>
    </NavLink>
    <NavLink to="/driver/trips">
      <i className="bi bi-truck fs-5" />
      <span>Trips</span>
    </NavLink>
    <NavLink to="/driver/tracking">
      <i className="bi bi-geo-alt fs-5" />
      <span>GPS</span>
    </NavLink>
    <NavLink to="/driver/profile">
      <i className="bi bi-person fs-5" />
      <span>Profile</span>
    </NavLink>
  </nav>
);

export default function DriverLayout() {
  return (
    <PortalLayout
      portalLabel="Driver Mobile Portal"
      navItems={DRIVER_NAV}
      routeTitles={TITLES}
      profilePath="/driver/profile"
      settingsPath="/driver/appearance"
      mobileNav={MOBILE_NAV}
    />
  );
}
