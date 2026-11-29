import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../services/notificationService';
import errorMessage from '../../services/errorMessage';
import Loader from '../../components/common/Loader';

export default function CustomerNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    getNotifications()
      .then(({ data }) => {
        if (active) setNotifications(data.data || []);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, 'Unable to load notifications.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const markRead = async (id) => {
    setUpdating(true);
    try {
      await markNotificationRead(id);
      setNotifications((current) => current.map((item) => item._id === id ? { ...item, isRead: true } : item));
    } catch (err) {
      setError(errorMessage(err, 'Unable to update this notification.'));
    } finally {
      setUpdating(false);
    }
  };

  const markAllRead = async () => {
    setUpdating(true);
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      setError(errorMessage(err, 'Unable to update notifications.'));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <Loader text="Loading notifications..." />;

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-end gap-3">
        <div>
          <h4>Notifications</h4>
          <p className="text-muted small">Shipment updates and account messages from your RouteFlow workspace.</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={markAllRead} disabled={updating}>
            <i className="bi bi-check2-all me-1" />Mark all as read
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="rf-card notification-list">
        {notifications.length === 0 ? (
          <div className="empty-state">
            <i className="bi bi-bell" />
            You’re all caught up. New shipment updates will appear here.
          </div>
        ) : notifications.map((notification) => (
          <article className={`notification-item${notification.isRead ? '' : ' unread'}`} key={notification._id}>
            <span className="notification-icon"><i className="bi bi-bell" /></span>
            <div className="flex-grow-1 min-w-0">
              <div className="d-flex flex-wrap justify-content-between gap-2">
                <h6 className="fw-bold mb-1">{notification.title}</h6>
                <time className="small text-muted" dateTime={notification.createdAt}>
                  {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ''}
                </time>
              </div>
              <p className="small text-muted mb-2">{notification.message}</p>
              <div className="d-flex flex-wrap align-items-center gap-3">
                {notification.link && <Link to={notification.link} className="small fw-semibold text-decoration-none">View update <i className="bi bi-arrow-right" /></Link>}
                {!notification.isRead && (
                  <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => markRead(notification._id)} disabled={updating}>
                    Mark as read
                  </button>
                )}
              </div>
            </div>
            {!notification.isRead && <span className="notification-unread-dot" aria-label="Unread" />}
          </article>
        ))}
      </div>
    </>
  );
}
