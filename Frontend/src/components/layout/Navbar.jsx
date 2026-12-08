import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

const titles = {
  '/admin/dashboard': 'Platform Admin Dashboard',
  '/admin/customers': 'Customer Management',
  '/admin/drivers': 'Platform Drivers',
  '/admin/vehicles': 'Platform Vehicles',
  '/admin/routes': 'Platform Routes',
  '/admin/shipments': 'Platform Shipments',
  '/customer/dashboard': 'Customer Dashboard',
  '/customer/shipments': 'My Shipments',
  '/provider/dashboard': 'Provider Dashboard',
  '/provider/shipments': 'Active Shipments',
  '/driver/dashboard': 'Driver Operations',
  '/driver/trips': 'Assigned Trips',
};

export default function Navbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const title = titles[pathname] || 'RouteFlow';

  return (
    <div className="top-navbar">
      <span className="navbar-title">{title}</span>
      <div className="navbar-right">
        <span className="badge bg-primary-subtle text-primary fw-semibold px-3 py-2">
          <i className="bi bi-person-circle me-1" />
          {user?.name}
        </span>
        <span className="badge bg-success-subtle text-success fw-semibold px-3 py-2">
          {user?.role}
        </span>
      </div>
    </div>
  );
}
