import { useEffect, useState } from 'react';

export default function DashboardWelcome({ userName, role, onClose }) {
  const flagKey = 'rf_just_logged_in';
  const [show, setShow] = useState(localStorage.getItem(flagKey) === 'true');

  // Remove the flag on first mount so it only shows once per login session
  useEffect(() => {
    if (show) {
      localStorage.removeItem(flagKey);
      // Auto-hide after animation plays
      const timer = setTimeout(() => setShow(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [show, flagKey]);

  if (!show) return null;

  const roleLabels = {
    admin: 'Admin Portal',
    customer: 'Customer Portal',
    provider: 'Provider Portal',
    driver: 'Driver Portal',
  };

  const handleClose = () => {
    setShow(false);
    onClose?.();
  };

  return (
    <div className="dashboard-welcome success" role="alert" aria-live="polite">
      <div className="dashboard-welcome-icon">
        <svg className="checkmark" viewBox="0 0 52 52">
          <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none" />
          <path className="checkmark-check" fill="none" d="M14 27a1 1 0 0 1 1-1h2l6 6 10-10a1 1 0 1 1 1.414 1.414l-11 11a1 1 0 0 1-1.414 0l-7-7a1 1 0 0 1-1-1z" />
        </svg>
      </div>
      <div className="dashboard-welcome-text">
        <strong>Welcome back, {userName || 'User'}!</strong>
        <span className="dashboard-welcome-sub">You have successfully logged into {roleLabels[role] || 'Dashboard'}.</span>
      </div>
      <button className="dashboard-welcome-close" onClick={handleClose} aria-label="Dismiss">
        <i className="bi bi-x" />
      </button>
    </div>
  );
}
