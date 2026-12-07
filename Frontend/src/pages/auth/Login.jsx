import { useCallback, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getRoleHomePath } from '../../context/roleHome';
import BrandLockup from '../../components/common/BrandLockup';
import ThemeToggle from '../../components/common/ThemeToggle';
import LoginFeedback from '../../components/common/LoginFeedback';
import { login } from '../../services/authService';
import errorMessage from '../../services/errorMessage';

const WORKSPACES = [
  { id: 'customer', label: 'Customer', icon: 'bi-box-seam', detail: 'Shipments' },
  { id: 'provider', label: 'Provider', icon: 'bi-building', detail: 'Fleet & orders' },
  { id: 'driver', label: 'Driver', icon: 'bi-truck', detail: 'Assigned trips' },
  { id: 'admin', label: 'Admin', icon: 'bi-shield-lock', detail: 'Platform' },
];

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const validRoles = ['customer', 'provider', 'driver', 'admin'];
  const selectedRole = validRoles.includes(searchParams.get('role')) ? searchParams.get('role') : 'customer';
  const [form, setForm] = useState({ email: '', password: '' });
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', message: string }
  const [loading, setLoading] = useState(false);
  const { login: authLogin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);
    try {
      const { data } = await login({ ...form, role: selectedRole });
      authLogin(data.user, data.token, {
        provider: data.provider || null,
        customer: data.customer || null,
        driver: data.driver || null,
      });
      setFeedback({ type: 'success', message: 'Login successful! Redirecting...' });
      localStorage.setItem('rf_just_logged_in', 'true');
      setTimeout(() => {
        navigate(getRoleHomePath(data.user.role));
      }, 1200);
    } catch (err) {
      const msg = errorMessage(err, 'Login failed. Please verify your credentials.');
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {feedback && (
        <LoginFeedback type={feedback.type} message={feedback.message} onClose={clearFeedback} />
      )}
      <div className="auth-card" style={{ maxWidth: 480 }}>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <Link to="/" className="text-decoration-none">
            <BrandLockup size={34} />
          </Link>
          <div className="d-flex align-items-center gap-2">
            <ThemeToggle />
            <Link to="/track" className="btn btn-sm btn-outline-secondary">
              <i className="bi bi-radar me-1" />Track
            </Link>
          </div>
        </div>

        <h4 className="fw-bold mb-1">Welcome back</h4>

        <div className="auth-role-grid row g-2 mb-3">
          {WORKSPACES.map((role) => (
            <div className="col-6 col-sm-3" key={role.id}>
              <button
                type="button"
                className={`btn w-100 text-start ${selectedRole === role.id ? 'selected' : ''}`}
                onClick={() => setSearchParams({ role: role.id })}
                aria-pressed={selectedRole === role.id}
              >
                <i className={`bi ${role.icon} fs-5 d-block mb-1`} />
                <span className="d-block fw-bold small">{role.label}</span>
                <span className="d-block text-muted" style={{ fontSize: '0.67rem' }}>{role.detail}</span>
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Email Address</label>
            <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required autoFocus />
          </div>
          <div className="mb-4">
            <label className="form-label">Password</label>
            <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} required />
          </div>
          <button type="submit" className="btn btn-primary w-100 py-2" disabled={loading}>
            {loading && <span className="spinner-border spinner-border-sm me-2" />}
            Sign In to {WORKSPACES.find((w) => w.id === selectedRole)?.label} Portal
          </button>
        </form>

        <div className="text-center text-muted small mt-4 pt-3 border-top">
          New to RouteFlow?{' '}
          <Link to="/register" className="fw-semibold text-decoration-none">Create an account</Link>
          <div className="mt-2">
            <Link to="/" className="text-muted text-decoration-none">
              <i className="bi bi-arrow-left me-1" />Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
