import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../services/notificationService';
import ThemeToggle from '../common/ThemeToggle';

export default function PortalNavbar({ title, searchPlaceholder, onSearchSubmit, profilePath, settingsPath, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuContainerRef = useRef(null);

  const loadNotifications = () => {
    getNotifications()
      .then(({ data }) => {
        setNotifications(data.data || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setShowNotif(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    if (onSearchSubmit) onSearchSubmit(query.trim());
  };

  const handleNotifClick = async (n) => {
    if (!n.isRead) {
      await markNotificationRead(n._id).catch(() => {});
      loadNotifications();
    }
    setShowNotif(false);
    if (n.link) navigate(n.link);
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    loadNotifications();
  };

  return (
    <header className="top-navbar">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-lg-none"
          onClick={onToggleSidebar}
          aria-label="Open navigation"
        >
          <i className="bi bi-list fs-5" />
        </button>
        <span className="fw-bold fs-6 text-truncate">{title}</span>
      </div>

      <div ref={menuContainerRef} className="d-flex align-items-center gap-2 gap-md-3">
        <ThemeToggle />

        {searchPlaceholder && (
          <form onSubmit={handleSearch} className="d-none d-md-flex input-group input-group-sm" style={{ width: 240 }}>
            <input
              type="text"
              className="form-control border-end-0"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn btn-outline-secondary border-start-0" type="submit" aria-label="Search">
              <i className="bi bi-search" />
            </button>
          </form>
        )}

        {/* Notifications Dropdown */}
        <div className="position-relative">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm position-relative d-flex align-items-center justify-content-center"
            style={{ width: 36, height: 36 }}
            onClick={() => {
              setShowNotif((s) => !s);
              setShowProfileMenu(false);
            }}
            aria-label="Notifications"
            aria-expanded={showNotif}
          >
            <i className="bi bi-bell" />
            {unreadCount > 0 && (
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.62rem' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="card border position-absolute end-0 mt-2" style={{ width: 320, zIndex: 1050 }}>
              <div className="card-header d-flex justify-content-between align-items-center py-2">
                <strong className="small">Notifications</strong>
                {unreadCount > 0 && (
                  <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none small" onClick={handleMarkAll}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-muted small">No notifications yet</div>
                ) : (
                  notifications.map((n) => (
                    <button
                      type="button"
                      key={n._id}
                      onClick={() => handleNotifClick(n)}
                      className={`btn w-100 text-start border-bottom rounded-0 px-3 py-2 ${n.isRead ? '' : 'bg-primary-subtle bg-opacity-25'}`}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <strong className="small">{n.title}</strong>
                        {!n.isRead && <span className="badge bg-primary rounded-circle p-1" />}
                      </div>
                      <div className="text-muted small text-truncate">{n.message}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="position-relative">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2 px-2 py-1"
            onClick={() => {
              setShowProfileMenu((s) => !s);
              setShowNotif(false);
            }}
            aria-expanded={showProfileMenu}
          >
            <span
              className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold"
              style={{ width: 26, height: 26, fontSize: '0.74rem' }}
            >
              {(user?.name || 'U')[0].toUpperCase()}
            </span>
            <span className="d-none d-sm-inline small fw-semibold">{user?.name}</span>
            <i className="bi bi-chevron-down small text-muted" />
          </button>

          {showProfileMenu && (
            <div className="card border position-absolute end-0 mt-2 py-1" style={{ width: 220, zIndex: 1050 }}>
              <div className="px-3 py-2 border-bottom">
                <div className="fw-semibold small text-truncate">{user?.name}</div>
                <div className="text-muted text-truncate" style={{ fontSize: '0.75rem' }}>{user?.email}</div>
              </div>
              {profilePath && (
                <Link className="dropdown-item small py-2 px-3" to={profilePath} onClick={() => setShowProfileMenu(false)}>
                  <i className="bi bi-person me-2" />My Profile
                </Link>
              )}
              {settingsPath && (
                <Link className="dropdown-item small py-2 px-3" to={settingsPath} onClick={() => setShowProfileMenu(false)}>
                  <i className="bi bi-palette me-2" />Appearance &amp; Settings
                </Link>
              )}
              <Link className="dropdown-item small py-2 px-3" to="/" onClick={() => setShowProfileMenu(false)}>
                <i className="bi bi-globe me-2" />Public Website
              </Link>
              <div className="dropdown-divider my-1" />
              <button type="button" className="dropdown-item small py-2 px-3 text-danger" onClick={logout}>
                <i className="bi bi-box-arrow-right me-2" />Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
