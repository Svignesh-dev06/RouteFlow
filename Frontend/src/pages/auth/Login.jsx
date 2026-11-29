import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getRoleHomePath } from '../../context/roleHome';
import { login } from '../../services/authService';
import errorMessage from '../../services/errorMessage';

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const validRoles = ['customer', 'provider', 'admin'];
  const selectedRole = validRoles.includes(searchParams.get('role')) ? searchParams.get('role') : 'customer';
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login: authLogin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await login({ ...form, role: selectedRole });
      authLogin(data.user, data.token, {
        provider: data.provider || null,
        customer: data.customer || null,
      });
      navigate(getRoleHomePath(data.user.role));
    } catch (err) {
      setError(errorMessage(err, 'Login failed. Please verify your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 440 }}>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <Link to="/" className="text-decoration-none text-dark fw-bold fs-4 d-flex align-items-center gap-2">
            <span className="brand-mark" style={{ width: 34, height: 34, fontSize: '1rem' }}>
              <i className="bi bi-truck" />
            </span>
            <span className="auth-logo">RouteFlow</span>
          </Link>
          <Link to="/track" className="btn btn-sm btn-outline-secondary">
            <i className="bi bi-radar me-1" />Track
          </Link>
        </div>

        <h4 className="mb-1">Welcome back</h4>
        <p className="text-muted small mb-3">Choose your workspace, then sign in with your RouteFlow account.</p>

        <div className="auth-role-grid row g-2 mb-3">
          {[
            { id: 'customer', label: 'Customer', icon: 'bi-box-seam', detail: 'Shipments' },
            { id: 'provider', label: 'Provider', icon: 'bi-truck', detail: 'Fleet operations' },
            { id: 'admin', label: 'Admin', icon: 'bi-shield-lock', detail: 'Platform tools' },
          ].map((role) => (
            <div className="col-4" key={role.id}>
              <button
                type="button"
                className={`btn w-100 text-start ${selectedRole === role.id ? 'selected' : ''}`}
                onClick={() => setSearchParams({ role: role.id })}
                aria-pressed={selectedRole === role.id}
              >
                <i className={`bi ${role.icon} fs-5 d-block mb-1`} />
                <span className="d-block fw-bold">{role.label}</span>
                <span className="d-block text-muted" style={{ fontSize: '0.68rem' }}>{role.detail}</span>
              </button>
            </div>
          ))}
        </div>

        <div className="small text-muted mb-3">
          <i className="bi bi-info-circle me-1 text-primary" />
          Choose the workspace for your account. Managers use the Admin workspace.
        </div>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Email Address</label>
            <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required autoFocus />
          </div>
          <div className="mb-4">
            <label className="form-label small fw-semibold">Password</label>
            <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} required />
          </div>
          <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={loading}>
            {loading && <span className="spinner-border spinner-border-sm me-2" />}
            Sign In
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
