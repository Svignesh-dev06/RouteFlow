import { useEffect } from 'react';

export default function LoginFeedback({ type, message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => onClose?.(), 3200);
    return () => clearTimeout(timer);
  }, [onClose]);

  const isSuccess = type === 'success';

  return (
    <div className={`login-feedback ${isSuccess ? 'success' : 'error'}`} role="alert" aria-live="polite">
      <div className="login-feedback-icon">
        {isSuccess ? (
          <svg className="checkmark" viewBox="0 0 52 52">
            <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none" />
            <path className="checkmark-check" fill="none" d="M14 27a1 1 0 0 1 1-1h2l6 6 10-10a1 1 0 1 1 1.414 1.414l-11 11a1 1 0 0 1-1.414 0l-7-7a1 1 0 0 1-1-1z" />
          </svg>
        ) : (
          <svg className="error-mark" viewBox="0 0 52 52">
            <circle className="error-circle" cx="26" cy="26" r="25" fill="none" />
            <line x1="17" y1="17" x2="35" y2="35" />
            <line x1="35" y1="17" x2="17" y2="35" />
          </svg>
        )}
      </div>
      <div className="login-feedback-text">
        <strong>{isSuccess ? 'Login successful!' : 'Login failed'}</strong>
        {message && <span className="login-feedback-sub">{message}</span>}
      </div>
      <button type="button" className="login-feedback-close" onClick={onClose} aria-label="Dismiss">
        <i className="bi bi-x" />
      </button>
    </div>
  );
}
