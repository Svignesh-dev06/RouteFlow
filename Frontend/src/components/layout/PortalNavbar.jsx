import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../services/notificationService';

export default function PortalNavbar({ title, searchPlaceholder, onSearchSubmit, profilePath, settingsPath, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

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
      <div className="d-flex align-items-center gap-3">
        <button
          className="btn btn-sm btn-outline-secondary d-lg-none"
          onClick={onToggleSidebar}
          aria-label="Open navigation"
        >
          <i className="bi bi-list fs-5" />
        </button>
        <span className="fw-bold text-dark fs-6">{title}</span>
      </div>

      <div className="d-flex align-items-center gap-2 gap-md-3">
        {searchPlaceholder && (
          <form onSubmit={handleSearch} className="d-none d-md-flex input-group input-group-sm" style={{ width: 250 }}>
            <input
              type="text"
              className="form-control bg-light border-end-0"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn btn-light border border-start-0 text-muted" type="submit" aria-label="Search">
              <i className="bi bi-search" />
            </button>
          </form>
        )}

        {/* Notifications Dropdown */}
        <div className="position-relative">
          <button
            className="btn btn-light btn-sm position-relative rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 38, height: 38 }}
            onClick={() => {
              setShowNotif((s) => !s);
              setShowProfileMenu(false);
            }}
            aria-label="Notifications"
          >
            <i className="bi bi-bell fs-6 text-secondary" />
            {unreadCount > 0 && (
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.62rem' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="card shadow-lg border position-absolute end-0 mt-2" style={{ width: 320, zIndex: 1050 }}>
              <div className="card-header bg-white d-flex justify-content-between align-items-center py-2">
                <strong className="small">Notifications</strong>
                {unreadCount > 0 && (
                  <button className="btn btn-link btn-sm p-0 text-decoration-none small" onClick={handleMarkAll}>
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
                      key={n._id}
                      onClick={() => handleNotifClick(n)}
                      className={`btn w-100 text-start border-bottom rounded-0 px-3 py-2 ${n.isRead ? 'bg-white' : 'bg-primary-subtle bg-opacity-25'}`}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <strong className="small text-dark">{n.title}</strong>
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
            className="btn btn-light btn-sm d-flex align-items-center gap-2 px-2 py-1 rounded-pill border"
            onClick={() => {
              setShowProfileMenu((s) => !s);
              setShowNotif(false);
            }}
          >
            <span
              className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold"
              style={{ width: 28, height: 28, fontSize: '0.78rem' }}
            >
              {(user?.name || 'U')[0].toUpperCase()}
            </span>
            <span className="d-none d-sm-inline small fw-semibold text-dark">{user?.name}</span>
            <i className="bi bi-chevron-down small text-muted" />
          </button>

          {showProfileMenu && (
            <div className="card shadow-lg border position-absolute end-0 mt-2 py-1" style={{ width: 210, zIndex: 1050 }}>
              <div className="px-3 py-2 border-bottom">
                <div className="fw-semibold small text-dark text-truncate">{user?.name}</div>
                <div className="text-muted text-truncate" style={{ fontSize: '0.75rem' }}>{user?.email}</div>
              </div>
              {profilePath && (
                <Link className="dropdown-item small py-2 px-3" to={profilePath} onClick={() => setShowProfileMenu(false)}>
                  <i className="bi bi-person me-2" />My Profile
                </Link>
              )}
              {settingsPath && (
                <Link className="dropdown-item small py-2 px-3" to={settingsPath} onClick={() => setShowProfileMenu(false)}>
                  <i className="bi bi-gear me-2" />Settings
                </Link>
              )}
              <Link className="dropdown-item small py-2 px-3" to="/" onClick={() => setShowProfileMenu(false)}>
                <i className="bi bi-globe me-2" />Public Site
              </Link>
              <div className="dropdown-divider my-1" />
              <button className="dropdown-item small py-2 px-3 text-danger" onClick={logout}>
                <i className="bi bi-box-arrow-right me-2" />Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
