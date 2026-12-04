import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getRoleHomePath } from '../../context/roleHome';
import BrandMark from '../common/BrandMark';
import PublicSupportChat from './PublicSupportChat';

const scrollPageTo = (top) => {
  window.scrollTo({ top, behavior: 'smooth' });
};

const scrollToSection = (id) => {
  const section = document.getElementById(id);
  if (!section) return;

  const navbarHeight = document.querySelector('.public-navbar')?.getBoundingClientRect().height || 0;
  let sectionTop = section.offsetTop;
  let offsetParent = section.offsetParent;
  while (offsetParent && offsetParent !== document.body) {
    sectionTop += offsetParent.offsetTop;
    offsetParent = offsetParent.offsetParent;
  }
  scrollPageTo(Math.max(0, sectionTop - navbarHeight - 16));
};

export default function PublicLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname !== '/') return;

    if (!location.hash) {
      scrollPageTo(0);
      return;
    }

    const targetId = location.hash.slice(1);
    const frameId = window.requestAnimationFrame(() => {
      scrollToSection(targetId);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [location.pathname, location.hash]);

  const handleHomeClick = (event) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      event.preventDefault();
      if (location.hash) navigate('/', { replace: true });
      scrollPageTo(0);
    }
  };

  const handleHashLink = (hash) => {
    setMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${hash}`);
      return;
    }

    window.requestAnimationFrame(() => {
      scrollToSection(hash);
    });
  };

  return (
    <div className="public-site d-flex flex-column min-vh-100 bg-white">
      <nav className="navbar navbar-expand-lg public-navbar sticky-top py-2">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-dark fs-4" to="/" onClick={handleHomeClick}>
            <BrandMark size={36} className="public-brand-mark" />
            <span className="d-flex flex-column">
              <span>Route<span className="text-primary">Flow</span></span>
              <small className="brand-subtitle">LOGISTICS &amp; TRANSPORT</small>
            </span>
          </Link>

          <button
            className="navbar-toggler border-0"
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation"
            aria-controls="public-nav-menu"
            aria-expanded={menuOpen}
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div id="public-nav-menu" className={`collapse navbar-collapse${menuOpen ? ' show' : ''}`}>
            <ul className="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-2 fw-medium">
              <li className="nav-item">
                <NavLink className="nav-link home-nav-link" to="/" end onClick={handleHomeClick}>
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className="nav-link btn btn-link text-decoration-none"
                  onClick={() => handleHashLink('quote-calculator')}
                >
                  Freight Marketplace
                </button>
              </li>
              <li className="nav-item">
                <button className="nav-link btn btn-link text-decoration-none" onClick={() => handleHashLink('services')}>
                  Capabilities
                </button>
              </li>
              <li className="nav-item">
                <button className="nav-link btn btn-link text-decoration-none" onClick={() => handleHashLink('roles')}>
                  Shippers &amp; Carriers
                </button>
              </li>
              <li className="nav-item">
                <button className="nav-link btn btn-link text-decoration-none" onClick={() => handleHashLink('active-lanes')}>
                  Active Lanes
                </button>
              </li>
              <li className="nav-item">
                <button className="nav-link btn btn-link text-decoration-none" onClick={() => handleHashLink('how-it-works')}>
                  How It Works
                </button>
              </li>
            </ul>

            <div className="d-flex align-items-center gap-2">
              {isAuthenticated ? (
                <>
                  <Link className="btn btn-primary btn-sm px-3 fw-semibold" to={getRoleHomePath(user?.role)} onClick={() => setMenuOpen(false)}>
                    <i className="bi bi-speedometer2 me-1" />
                    Go to Portal
                  </Link>
                  <button className="btn btn-outline-secondary btn-sm" onClick={() => { setMenuOpen(false); logout(); }}>
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link className="btn btn-link btn-sm px-3 fw-semibold text-decoration-none" to="/login" onClick={() => setMenuOpen(false)}>
                    Login
                  </Link>
                </>
              )}
              <button
                className="btn btn-primary btn-sm px-3 fw-semibold"
                onClick={() => handleHashLink('quote-calculator')}
              >
                Book Transportation
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow-1">
        <Outlet />
      </main>

      <footer className="public-footer pt-5 pb-4 mt-auto">
        <div className="container">
          <div className="row g-4 pb-4 border-bottom">
            <div className="col-lg-4">
              <div className="footer-brand d-flex align-items-center gap-2 mb-3">
                <BrandMark size={34} className="footer-brand-mark" />
                RouteFlow
              </div>
              <p className="small text-secondary mb-3">
                Freight booking, verified logistics providers, and shipment visibility for commercial cargo—all in one RouteFlow platform.
              </p>
              <div className="d-flex gap-2">
                <Link to="/track" className="btn btn-sm btn-outline-light">Track Package</Link>
                <Link to="/register?role=provider" className="btn btn-sm btn-primary">Partner With Us</Link>
              </div>
            </div>

            <div className="col-6 col-lg-2">
              <h6 className="mb-3">Platform</h6>
              <ul className="list-unstyled small d-grid gap-2">
                <li><Link to="/">Home</Link></li>
                <li><Link to="/track">Track Shipment</Link></li>
                <li><button className="btn btn-link p-0 text-start small" onClick={() => handleHashLink('quote-calculator')}>Freight Estimator</button></li>
                <li><button className="btn btn-link p-0 text-start small" onClick={() => handleHashLink('how-it-works')}>How It Works</button></li>
              </ul>
            </div>

            <div className="col-6 col-lg-3">
              <h6 className="mb-3">Portals</h6>
              <ul className="list-unstyled small d-grid gap-2">
                <li><Link to="/login">Customer Sign In</Link></li>
                <li><Link to="/register">Register as Customer</Link></li>
                <li><Link to="/register?role=provider">Register Logistics Provider</Link></li>
                <li><Link to="/faq">Help &amp; FAQ</Link></li>
              </ul>
            </div>

            <div className="col-lg-3">
              <h6 className="mb-3">Contact</h6>
              <ul className="list-unstyled small d-grid gap-2 text-secondary">
                <li><i className="bi bi-envelope me-2 text-primary" />support@routeflow.io</li>
                <li><i className="bi bi-telephone me-2 text-primary" />+91 800-555-0199</li>
                <li><i className="bi bi-geo-alt me-2 text-primary" />Bengaluru &amp; Mumbai Hubs</li>
              </ul>
            </div>
          </div>

          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-3 small text-secondary">
            <span>&copy; {new Date().getFullYear()} RouteFlow Logistics Platform. All rights reserved.</span>
            <span>Freight booking &bull; Verified provider network &bull; Shipment tracking</span>
          </div>
        </div>
      </footer>
      <PublicSupportChat />
    </div>
  );
}
