import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

const titles = {
  '/dashboard': 'Dashboard',
  '/customers': 'Customers',
  '/drivers': 'Drivers',
  '/vehicles': 'Vehicles',
  '/routes': 'Routes',
  '/shipments': 'Shipments',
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
