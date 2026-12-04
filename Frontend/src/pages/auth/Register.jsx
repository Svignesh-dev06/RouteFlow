import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getRoleHomePath } from '../../context/roleHome';
import BrandMark from '../../components/common/BrandMark';
import ThemeToggle from '../../components/common/ThemeToggle';
import { register } from '../../services/authService';
import errorMessage from '../../services/errorMessage';

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'provider' ? 'provider' : 'customer';
  const [role, setRole] = useState(initialRole);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    company: '',
    companyName: '',
    city: '',
    state: '',
    licenseNumber: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const formRef = useRef(null);
  const { login: authLogin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleContinue = () => {
    if (!formRef.current?.reportValidity()) return;
    setError('');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        role,
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        company: form.company,
        ...(role === 'provider'
          ? {
              companyName: form.companyName,
              city: form.city,
              state: form.state,
              licenseNumber: form.licenseNumber,
              description: form.description,
            }
          : {}),
      };
      const { data } = await register(payload);
      authLogin(data.user, data.token, {
        provider: data.provider || null,
        customer: data.customer || null,
      });
      navigate(getRoleHomePath(data.user.role));
    } catch (err) {
      setError(errorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 640 }}>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <Link to="/" className="text-decoration-none d-flex align-items-center gap-2">
            <BrandMark size={36} />
            <span className="auth-logo fs-4">RouteFlow</span>
          </Link>
          <div className="d-flex align-items-center gap-3">
            <ThemeToggle />
            <Link to="/" className="small text-muted text-decoration-none">Back to home</Link>
          </div>
        </div>

        <h4 className="fw-bold mb-1">Create your RouteFlow account</h4>
        <p className="text-muted small mb-0">Start with your account details, then add your shipping or company profile.</p>

        <div className="auth-progress" aria-label={`Registration step ${step} of 2`}>
          <div className={`auth-progress-step ${step === 1 ? 'active' : 'complete'}`}>
            <span>{step > 1 ? <i className="bi bi-check-lg" /> : '1'}</span>
            Account
          </div>
          <div className="auth-progress-line" />
          <div className={`auth-progress-step ${step === 2 ? 'active' : ''}`}>
            <span>2</span>
            {role === 'provider' ? 'Company profile' : 'Shipping profile'}
          </div>
        </div>

        {step === 1 && (
          <div className="mb-4">
            <div className="small fw-semibold mb-2">Choose how you will use RouteFlow</div>
            <div className="auth-role-grid row g-2">
              <div className="col-sm-6">
                <button
                  type="button"
                  className={`btn w-100 text-start ${role === 'customer' ? 'selected' : ''}`}
                  onClick={() => setRole('customer')}
                  aria-pressed={role === 'customer'}
                >
                  <i className="bi bi-box-seam fs-5 d-block mb-1" />
                  <span className="fw-bold">Customer</span>
                  <span className="d-block text-muted small">Book and track freight shipments</span>
                </button>
              </div>
              <div className="col-sm-6">
                <button
                  type="button"
                  className={`btn w-100 text-start ${role === 'provider' ? 'selected' : ''}`}
                  onClick={() => setRole('provider')}
                  aria-pressed={role === 'provider'}
                >
                  <i className="bi bi-truck fs-5 d-block mb-1" />
                  <span className="fw-bold">Logistics Provider</span>
                  <span className="d-block text-muted small">Manage fleet and fulfill orders</span>
                </button>
              </div>
            </div>
            {role === 'provider' && (
              <div className="alert alert-info py-2 small d-flex align-items-center gap-2 mt-3 mb-0">
                <i className="bi bi-shield-check" />
                <span>Provider operations unlock after administrator approval.</span>
              </div>
            )}
          </div>
        )}

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}

        <form ref={formRef} onSubmit={handleSubmit}>
          {step === 1 ? (
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">{role === 'provider' ? 'Contact person' : 'Full name'} *</label>
                <input name="name" className="form-control" value={form.name} onChange={handleChange} autoComplete="name" required autoFocus />
              </div>
              <div className="col-md-6">
                <label className="form-label">Phone number *</label>
                <input name="phone" type="tel" className="form-control" placeholder="+91 9876543210" value={form.phone} onChange={handleChange} autoComplete="tel" required />
              </div>
              <div className="col-12">
                <label className="form-label">Email address *</label>
                <input name="email" type="email" className="form-control" value={form.email} onChange={handleChange} autoComplete="email" required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Password *</label>
                <input name="password" type="password" className="form-control" value={form.password} onChange={handleChange} autoComplete="new-password" minLength={6} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Confirm password *</label>
                <input name="confirmPassword" type="password" className="form-control" value={form.confirmPassword} onChange={handleChange} autoComplete="new-password" minLength={6} required />
              </div>
              <div className="col-12 d-flex justify-content-end pt-2">
                <button type="button" className="btn btn-primary px-4" onClick={handleContinue}>
                  Continue <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          ) : (
            <div className="row g-3">
              {role === 'customer' ? (
                <>
                  <div className="col-12">
                    <label className="form-label">Company (optional)</label>
                    <input name="company" className="form-control" value={form.company} onChange={handleChange} autoComplete="organization" />
                  </div>
                  <div className="col-12">
                    <div className="p-3 rounded border small text-muted" style={{ background: 'var(--color-surface-subtle)' }}>
                      <i className="bi bi-info-circle text-primary me-2" />
                      You can add saved pickup and delivery addresses from your customer portal after registration.
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="col-md-6">
                    <label className="form-label">Logistics company name *</label>
                    <input name="companyName" className="form-control" value={form.companyName} onChange={handleChange} autoComplete="organization" required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Transport license number</label>
                    <input name="licenseNumber" className="form-control" value={form.licenseNumber} onChange={handleChange} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">City *</label>
                    <input name="city" className="form-control" value={form.city} onChange={handleChange} autoComplete="address-level2" required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">State</label>
                    <input name="state" className="form-control" value={form.state} onChange={handleChange} autoComplete="address-level1" />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Fleet and service overview</label>
                    <textarea name="description" className="form-control" rows={3} placeholder="Describe fleet types, coverage regions, and capabilities..." value={form.description} onChange={handleChange} />
                  </div>
                </>
              )}
              <div className="col-12 d-flex justify-content-between pt-2">
                <button type="button" className="btn btn-outline-secondary px-4" onClick={() => setStep(1)}>
                  <i className="bi bi-arrow-left me-1" />Back
                </button>
                <button type="submit" className="btn btn-primary px-4" disabled={loading}>
                  {loading && <span className="spinner-border spinner-border-sm me-2" />}
                  {role === 'provider' ? 'Submit provider application' : 'Create customer account'}
                </button>
              </div>
            </div>
          )}
        </form>

        <p className="text-center text-muted small mt-4 mb-0">
          Already have an account? <Link to="/login" className="fw-semibold text-decoration-none">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
