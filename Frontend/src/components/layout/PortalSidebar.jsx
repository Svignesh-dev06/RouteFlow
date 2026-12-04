import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import BrandMark from '../common/BrandMark';

export default function PortalSidebar({ portalLabel, navItems, isOpen, onClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar${isOpen ? ' open' : ''}`}>
        <div className="sidebar-brand d-flex justify-content-between align-items-center">
          <div>
            <Link to="/" className="text-decoration-none">
              <h5 className="d-flex align-items-center gap-2">
                <BrandMark size={30} className="portal-brand-mark" />
                <span>RouteFlow</span>
              </h5>
            </Link>
            <small>{portalLabel}</small>
          </div>
          <button className="btn btn-sm text-white-50 d-lg-none" onClick={onClose} aria-label="Close menu">
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item, idx) =>
            item.section ? (
              <div key={`sec-${idx}`} className="nav-section-label">
                {item.section}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              >
                <i className={`bi ${item.icon}`} />
                <span className="flex-grow-1">{item.label}</span>
                {item.badge > 0 && (
                  <span className="badge bg-warning text-dark rounded-pill" style={{ fontSize: '0.68rem' }}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            )
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="d-flex align-items-center gap-2 text-white-50 small mb-2">
            <i className="bi bi-person-circle fs-5 text-primary" />
            <div className="min-w-0">
              <div className="text-white fw-semibold text-truncate">{user?.name || 'User'}</div>
              <div className="text-uppercase" style={{ fontSize: '0.65rem', letterSpacing: '0.5px' }}>
                {user?.role}
              </div>
            </div>
          </div>
          <button className="btn btn-sm btn-outline-light w-100 opacity-75" onClick={logout}>
            <i className="bi bi-box-arrow-right me-2" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
