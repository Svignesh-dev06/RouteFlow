import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import BrandMark from '../common/BrandMark';

const navItems = [
  { to: '/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { section: 'Fleet Management' },
  { to: '/drivers', icon: 'bi-person-badge', label: 'Drivers' },
  { to: '/vehicles', icon: 'bi-truck', label: 'Vehicles' },
  { section: 'Operations' },
  { to: '/routes', icon: 'bi-signpost-split', label: 'Routes' },
  { to: '/shipments', icon: 'bi-box-seam', label: 'Shipments' },
  { section: 'Business' },
  { to: '/customers', icon: 'bi-people', label: 'Customers' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-brand">
        <h5 className="d-flex align-items-center gap-2"><BrandMark size={30} className="portal-brand-mark" />RouteFlow</h5>
        <small>Logistics Platform</small>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item, i) =>
          item.section ? (
            <div key={i} className="nav-section-label">{item.section}</div>
          ) : (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
              <i className={`bi ${item.icon}`} />
              {item.label}
            </NavLink>
          )
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="text-white-50 small mb-2">
          <i className="bi bi-person-circle me-2" />
          {user?.name || 'User'}
        </div>
        <button className="btn btn-sm btn-outline-secondary w-100" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right me-2" />Logout
        </button>
      </div>
    </div>
  );
}
