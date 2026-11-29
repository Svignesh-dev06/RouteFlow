import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPublicProviders, getPublicStats, submitContactInquiry } from '../../services/publicService';
import { useAuth } from '../../context/useAuth';
import errorMessage from '../../services/errorMessage';
import TruckIllustration from '../../components/common/TruckIllustration';
import { FAQS } from '../../data/faqs';

const SERVICES = [
  {
    icon: 'bi-lightning-charge-fill',
    color: 'text-primary bg-primary-subtle',
    title: 'Express Parcel Delivery',
    desc: 'Priority door-to-door parcel shipping with live milestone updates and guaranteed dispatch windows.',
  },
  {
    icon: 'bi-truck',
    color: 'text-dark bg-light',
    title: 'Commercial Freight & FTL',
    desc: 'Full and partial truckload movement for commercial, palletized, and heavy cargo through verified carriers.',
  },
  {
    icon: 'bi-snow',
    color: 'text-success bg-success-subtle',
    title: 'Cold Chain Logistics',
    desc: 'Temperature-sensitive transport for pharmaceuticals, perishables, and specialty cargo.',
  },
  {
    icon: 'bi-signpost-split-fill',
    color: 'text-warning bg-warning-subtle',
    title: 'Smart Route Planning',
    desc: 'Optimize multi-stop transit corridors, driver assignments, and vehicle utilization from one hub.',
  },
  {
    icon: 'bi-radar',
    color: 'text-danger bg-danger-subtle',
    title: 'Real-Time Shipment Tracking',
    desc: 'Shareable tracking IDs with transparent pickup, in-transit, out-for-delivery, and proof-of-delivery timelines.',
  },
  {
    icon: 'bi-shield-check',
    color: 'text-primary bg-primary-subtle',
    title: 'Verified Carrier Network',
    desc: 'Every logistics provider undergoes platform admin verification before accepting commercial shipments.',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote: 'Moving our regional B2B dispatches onto RouteFlow cut booking time in half and gave our buyers instant tracking links.',
    author: 'Aarav Mehta',
    role: 'Operations Lead, Apex Retail (Sample)',
  },
  {
    quote: 'As a mid-sized fleet carrier, receiving structured shipment requests and assigning drivers and trucks in one portal keeps our trucks full.',
    author: 'Priya Nair',
    role: 'Fleet Director, SwiftHaul Logistics (Sample)',
  },
  {
    quote: 'The approval workflow and live status timeline eliminated dozens of daily phone calls between our warehouse and carriers.',
    author: 'Vikram Rao',
    role: 'Supply Chain Manager, MedLine (Sample)',
  },
];

function AnimatedStat({ value }) {
  const [count, setCount] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const statRef = useRef(null);

  useEffect(() => {
    const element = statRef.current;
    if (!element) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      const frameId = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frameId);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = Number(value);
    if (!isVisible || !Number.isFinite(target)) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const startingCount = Math.max(1000, Math.ceil(target * 1.4));
    const duration = 1400;
    let startTime;
    let frameId;
    const animateCount = (timestamp) => {
      if (startTime === undefined) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.round(startingCount + (target - startingCount) * progress));
      if (progress < 1) frameId = requestAnimationFrame(animateCount);
    };

    frameId = requestAnimationFrame(animateCount);
    return () => cancelAnimationFrame(frameId);
  }, [isVisible, value]);

  const numericValue = Number(value);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const displayValue = Number.isFinite(numericValue)
    ? (prefersReducedMotion || !isVisible ? numericValue : (count ?? Math.max(1000, Math.ceil(numericValue * 1.4)))).toLocaleString()
    : value;

  return <div ref={statRef} className="fs-4 fw-bold text-dark">{displayValue}</div>;
}

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [providers, setProviders] = useState([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providerError, setProviderError] = useState('');
  const [trackInput, setTrackInput] = useState('');
  const [quoteWeight, setQuoteWeight] = useState(100);
  const [quoteProviderId, setQuoteProviderId] = useState('');
  const [activeFaq, setActiveFaq] = useState(0);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    subject: '',
    message: '',
  });
  const [contactStatus, setContactStatus] = useState({ type: '', text: '' });
  const [sendingContact, setSendingContact] = useState(false);

  useEffect(() => {
    getPublicStats().then(({ data }) => setStats(data.data)).catch(() => {});
    getPublicProviders()
      .then(({ data }) => {
        const availableProviders = data.data || [];
        setProviders(availableProviders);
        setQuoteProviderId(availableProviders[0]?._id || '');
      })
      .catch((err) => setProviderError(errorMessage(err, 'Unable to load provider rates.')))
      .finally(() => setProvidersLoading(false));
  }, []);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    navigate(`/track/${encodeURIComponent(trackInput.trim())}`);
  };

  const handleBookCta = () => {
    if (isAuthenticated && user?.role === 'customer') {
      navigate('/customer/book-shipment');
    } else if (isAuthenticated) {
      navigate('/login');
    } else {
      navigate('/register');
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSendingContact(true);
    setContactStatus({ type: '', text: '' });
    try {
      const { data } = await submitContactInquiry(contactForm);
      setContactStatus({ type: 'success', text: data.message });
      setContactForm({ name: '', email: '', phone: '', company: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({ type: 'danger', text: errorMessage(err, 'Failed to send message.') });
    } finally {
      setSendingContact(false);
    }
  };

  const quoteProvider = providers.find((provider) => provider._id === quoteProviderId);
  const parsedQuoteWeight = Number(quoteWeight);
  const quoteEstimate = quoteProvider && Number.isFinite(parsedQuoteWeight) && parsedQuoteWeight >= 0.5
    ? Math.round(parsedQuoteWeight * (quoteProvider.baseRatePerKg || 45))
    : null;

  return (
    <>
      {stats?.announcementBanner && (
        <div className="bg-primary text-white text-center py-2 px-3 small fw-medium">
          <i className="bi bi-megaphone me-2" />
          {stats.announcementBanner}
        </div>
      )}

      <section className="hero-section rf-reveal">
        <div className="hero-art">
          <TruckIllustration />
        </div>
        <div className="container hero-content">
          <div className="hero-copy">
            <div className="hero-copy-top">
              <div className="hero-badge">
                <i className="bi bi-truck-front-fill text-primary" />
                Commercial &amp; heavy freight logistics
              </div>
              <h1 className="hero-title">
                Heavy Freight &amp; Goods Transport,
                <br />
                <span>Engineered for Precision.</span>
              </h1>
            </div>
            <div className="hero-copy-bottom">
              <p className="hero-description mb-4">
                Move commercial and heavy freight with verified providers, straightforward booking, and shipment updates from pickup to delivery.
              </p>
              <div className="hero-actions d-flex flex-wrap gap-3">
                <button className="btn btn-primary" onClick={handleBookCta}>
                  <i className="bi bi-box-seam me-2" />Book a Freight Shipment
                </button>
                <Link to="/track" className="btn btn-outline-primary">
                  <i className="bi bi-radar me-2" />Track a Shipment
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-3 mt-4 small text-secondary">
                <span><i className="bi bi-shield-check text-success me-1" />Verified provider network</span>
                <span><i className="bi bi-radar text-primary me-1" />Shipment visibility</span>
                <span><i className="bi bi-boxes text-primary me-1" />Commercial cargo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="shipment-tracking" className="tracking-callout rf-reveal" aria-label="Track a shipment">
        <div className="container">
          <div className="tracking-panel">
            <div className="tracking-panel-copy">
              <div className="fw-bold text-dark">Instant waybill lookup</div>
              <div className="small text-muted">Follow your shipment with its RouteFlow tracking number.</div>
            </div>
            <form onSubmit={handleQuickTrack} className="tracking-panel-form">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0 text-primary">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Enter your tracking ID or waybill"
                  aria-label="Shipment tracking ID"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Track live <i className="bi bi-arrow-right ms-1" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="public-stat-strip rf-reveal">
        <div className="container">
          <div className="row g-3 text-center">
            {[
              { label: 'Shipments processed', val: stats?.totalShipments ?? '—', icon: 'bi-box-seam text-primary' },
              { label: 'Successful deliveries', val: stats?.deliveredShipments ?? '—', icon: 'bi-check2-circle text-success' },
              { label: 'Verified providers', val: stats?.activeProviders ?? '—', icon: 'bi-building-check text-primary' },
              { label: 'Vehicles and routes', val: stats ? (stats.totalVehicles ?? 0) + (stats.totalRoutes ?? 0) : '—', icon: 'bi-truck text-warning' },
            ].map((s) => (
              <div className="col-6 col-md-3" key={s.label}>
                <div className="public-stat-item d-flex flex-column align-items-center">
                  <i className={`bi ${s.icon} fs-4 mb-1`} />
                  <AnimatedStat value={s.val} />
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="quote-calculator" className="quote-estimator public-section section-soft rf-reveal">
        <div className="container">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-lg-5">
              <span className="section-eyebrow"><i className="bi bi-calculator" />Transparent freight pricing</span>
              <h2 className="fw-bold mb-3">Get a quick standard-freight estimate.</h2>
              <p className="text-muted mb-4">
                Preview a weight-based estimate using a verified provider&apos;s published base rate. Final pricing is confirmed during booking and can vary by service and shipment details.
              </p>
              <button className="btn btn-primary" onClick={handleBookCta}>
                Continue to booking <i className="bi bi-arrow-up-right ms-1" />
              </button>
            </div>
            <div className="col-lg-7">
              <div className="quote-calculator-card">
                <div className="quote-calculator-fields">
                  <div>
                    <label className="form-label small fw-semibold" htmlFor="quote-provider">Verified provider</label>
                    <select
                      id="quote-provider"
                      className="form-select"
                      value={quoteProviderId}
                      onChange={(event) => setQuoteProviderId(event.target.value)}
                      disabled={providersLoading || providers.length === 0}
                    >
                      {providersLoading && <option value="">Loading provider rates…</option>}
                      {!providersLoading && providers.length === 0 && (
                        <option value="">{providerError ? 'Provider rates unavailable' : 'No verified providers available'}</option>
                      )}
                      {providers.map((provider) => (
                        <option value={provider._id} key={provider._id}>{provider.companyName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold" htmlFor="quote-weight">Cargo weight</label>
                    <div className="input-group">
                      <input
                        id="quote-weight"
                        type="number"
                        className="form-control"
                        min="0.5"
                        step="0.5"
                        value={quoteWeight}
                        onChange={(event) => setQuoteWeight(event.target.value)}
                      />
                      <span className="input-group-text">kg</span>
                    </div>
                  </div>
                </div>
                <div className="quote-calculator-result">
                  <div>
                    <div className="quote-result-label">Estimated base freight</div>
                    <div className="quote-result-note">
                      {providersLoading
                        ? 'Loading current provider rates…'
                        : providerError
                          ? providerError
                          : quoteProvider
                            ? quoteEstimate === null
                              ? 'Enter a cargo weight of at least 0.5 kg.'
                              : `₹${quoteProvider.baseRatePerKg || 45} per kg · ${quoteProvider.companyName}`
                            : 'No verified provider rates are currently available.'}
                    </div>
                  </div>
                  <strong>{quoteEstimate === null ? '—' : `₹${quoteEstimate.toLocaleString('en-IN')}`}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="public-section bg-white rf-reveal">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 660 }}>
            <span className="section-eyebrow"><i className="bi bi-grid-1x2" />Specialized logistics capabilities</span>
            <h2 className="fw-bold mb-2">Freight and fleet operations, all in one place.</h2>
            <p className="text-muted">From everyday consignments to commercial cargo, manage bookings, verified carriers, routes, and delivery updates in one platform.</p>
          </div>

          <div className="row g-4">
            {SERVICES.map((srv) => (
              <div className="col-md-6 col-lg-4" key={srv.title}>
                <div className="service-card">
                  <div className={`service-icon-box ${srv.color}`}>
                    <i className={`bi ${srv.icon}`} />
                  </div>
                  <h5 className="fw-bold mb-2">{srv.title}</h5>
                  <p className="text-muted small mb-0">{srv.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose RouteFlow & About Us */}
      <section id="about" className="public-section section-soft rf-reveal">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">About RouteFlow</span>
              <h2 className="fw-bold mb-3">Why Businesses &amp; Carriers Choose RouteFlow</h2>
              <p className="text-muted mb-4">
                Modern supply chains cannot rely on spreadsheets and disconnected phone updates. RouteFlow brings shippers, logistics companies, and platform governance onto one transparent SaaS workspace.
              </p>
              <div className="d-grid gap-3">
                {[
                  ['Role-Segregated Portals', 'Dedicated dashboards and permissions for Customers, Logistics Providers, and Platform Administrators.'],
                  ['Verified Carrier Onboarding', 'Providers undergo admin approval before accepting live customer bookings.'],
                  ['Real-Time Operational Audit', 'Every pickup, transit checkpoint, driver assignment, and delivery is logged chronologically.'],
                ].map(([title, text]) => (
                  <div key={title} className="feature-row d-flex gap-3 align-items-start bg-white p-3">
                    <span className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 32, height: 32 }}>
                      <i className="bi bi-check-lg" />
                    </span>
                    <div>
                      <h6 className="fw-bold mb-1">{title}</h6>
                      <p className="text-muted small mb-0">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-6">
              <div className="rf-card p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">Approved Network Carriers</h5>
                  <span className={`badge ${providerError ? 'bg-warning-subtle text-warning-emphasis' : 'bg-success-subtle text-success'}`}>
                    {providersLoading ? 'Loading' : providerError ? 'Unavailable' : `${providers.length} Active`}
                  </span>
                </div>
                {providers.length === 0 ? (
                  <div className="text-center py-4 text-muted small">
                    <i className="bi bi-building d-block fs-2 mb-2 opacity-50" />
                    {providersLoading
                      ? 'Loading approved logistics providers…'
                      : providerError || 'Logistics providers approved by platform admins appear here for direct booking.'}
                  </div>
                ) : (
                  <div className="d-grid gap-2">
                    {providers.slice(0, 4).map((p) => (
                      <div key={p._id} className="p-3 rounded-3 bg-light d-flex justify-content-between align-items-center">
                        <div>
                          <div className="fw-semibold">{p.companyName}</div>
                          <small className="text-muted">
                            {p.city || 'Regional'}{p.state ? `, ${p.state}` : ''} &bull; {(p.serviceTypes || []).join(', ')}
                          </small>
                        </div>
                        <span className="badge bg-primary-subtle text-primary">₹{p.baseRatePerKg}/kg</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-3 pt-3 border-top d-flex justify-content-between align-items-center">
                  <span className="small text-muted">Want to list your fleet?</span>
                  <Link to="/register?role=provider" className="btn btn-sm btn-outline-primary fw-semibold">
                    Apply as Provider
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="public-section bg-white rf-reveal">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 640 }}>
            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">How It Works</span>
            <h2 className="fw-bold mb-2">From Booking to Proof of Delivery</h2>
            <p className="text-muted">A clear four-step operational workflow designed for reliability.</p>
          </div>

          <div className="row g-4">
            {[
              { step: '01', icon: 'bi-pencil-square', title: 'Book & Select Carrier', desc: 'Customers enter pickup/drop addresses, cargo weight, and pick an approved logistics provider.' },
              { step: '02', icon: 'bi-check2-square', title: 'Provider Accepts & Assigns', desc: 'The provider reviews the request, accepts it, and assigns an available driver, vehicle, and route.' },
              { step: '03', icon: 'bi-truck', title: 'Live Transit Milestones', desc: 'Drivers & dispatchers update status from Picked Up to In Transit and Out for Delivery.' },
              { step: '04', icon: 'bi-house-check', title: 'Delivered & Analyzed', desc: 'Customers verify delivery on the live timeline while providers & admins track KPIs.' },
            ].map((item) => (
              <div className="col-sm-6 col-lg-3" key={item.step}>
                <div className="service-card text-center">
                  <div className="text-primary fw-bold small mb-2">STEP {item.step}</div>
                  <div className="service-icon-box bg-primary-subtle text-primary mx-auto">
                    <i className={`bi ${item.icon}`} />
                  </div>
                  <h6 className="fw-bold mb-2">{item.title}</h6>
                  <p className="text-muted small mb-0">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Customer vs Provider Benefits */}
          <div className="row g-4 mt-4">
            <div className="col-lg-6">
              <div className="rf-card p-4 h-100 border-primary border-opacity-25">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <i className="bi bi-person-check-fill text-primary fs-4" />
                  <h5 className="fw-bold mb-0">Customer Benefits</h5>
                </div>
                <ul className="list-unstyled d-grid gap-2 text-muted small mb-4">
                  <li><i className="bi bi-check-circle-fill text-success me-2" />Instant rate estimation across approved carriers</li>
                  <li><i className="bi bi-check-circle-fill text-success me-2" />Saved address book for fast repeat dispatches</li>
                  <li><i className="bi bi-check-circle-fill text-success me-2" />Real-time milestone timeline &amp; public tracking link</li>
                  <li><i className="bi bi-check-circle-fill text-success me-2" />Integrated support ticketing linked to shipments</li>
                </ul>
                <Link to="/register" className="btn btn-primary btn-sm">Start Shipping as Customer</Link>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="rf-card p-4 h-100 border-dark border-opacity-10">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <i className="bi bi-truck-front-fill text-dark fs-4" />
                  <h5 className="fw-bold mb-0">Logistics Provider Benefits</h5>
                </div>
                <ul className="list-unstyled d-grid gap-2 text-muted small mb-4">
                  <li><i className="bi bi-check-circle-fill text-primary me-2" />Centralized queue of incoming shipment requests</li>
                  <li><i className="bi bi-check-circle-fill text-primary me-2" />Full driver, vehicle, and route management suite</li>
                  <li><i className="bi bi-check-circle-fill text-primary me-2" />One-click dispatch assignment and status updates</li>
                  <li><i className="bi bi-check-circle-fill text-primary me-2" />Performance analytics, revenue estimates &amp; SLA tracking</li>
                </ul>
                <Link to="/register?role=provider" className="btn btn-outline-dark btn-sm">Register Your Fleet</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials (Clearly identified sample stories) */}
      <section className="public-section section-soft rf-reveal">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 640 }}>
            <span className="badge bg-secondary-subtle text-secondary rounded-pill px-3 py-2 mb-2">
              Sample Customer &amp; Partner Stories
            </span>
            <h2 className="fw-bold mb-2">Built for Growing Logistics Teams</h2>
            <p className="text-muted small">Illustrative scenarios showing how shippers and carriers use RouteFlow workflows.</p>
          </div>
          <div className="row g-4">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div className="col-md-4" key={t.author}>
                <div className="testimonial-card d-flex flex-column justify-content-between">
                  <p className="text-secondary small fst-italic mb-4">"{t.quote}"</p>
                  <div>
                    <div className="fw-bold small text-dark">{t.author}</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="public-section bg-white rf-reveal">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="text-center mb-5">
            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">FAQ</span>
            <h2 className="fw-bold">Frequently Asked Questions</h2>
          </div>

          <div className="accordion" id="rfFaq">
            {FAQS.slice(0, 4).map((item, idx) => (
              <div className="accordion-item border rounded-3 mb-3 overflow-hidden" key={item.id}>
                <h2 className="accordion-header">
                  <button
                    className={`accordion-button fw-semibold ${activeFaq === idx ? '' : 'collapsed'}`}
                    type="button"
                    onClick={() => setActiveFaq(activeFaq === idx ? -1 : idx)}
                  >
                    {item.q}
                  </button>
                </h2>
                {activeFaq === idx && (
                  <div className="accordion-body text-muted small">{item.a}</div>
                )}
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/faq" className="btn btn-outline-primary px-4">
              Explore all FAQs <i className="bi bi-arrow-right ms-2" />
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Us Section */}
      <section id="contact" className="public-section section-soft rf-reveal">
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-5">
              <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">Contact Us</span>
              <h2 className="fw-bold mb-3">Talk With Our Logistics Team</h2>
              <p className="text-muted mb-4">
                Have questions about enterprise freight, onboarding your carrier fleet, or platform capabilities? Send us a message directly.
              </p>
              <div className="d-grid gap-3 small">
                <div className="d-flex align-items-center gap-3">
                  <span className="stat-icon bg-primary-subtle text-primary"><i className="bi bi-envelope" /></span>
                  <div><div className="fw-semibold">Email</div><div className="text-muted">{stats?.supportEmail || 'support@routeflow.io'}</div></div>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <span className="stat-icon bg-success-subtle text-success"><i className="bi bi-telephone" /></span>
                  <div><div className="fw-semibold">Phone</div><div className="text-muted">{stats?.supportPhone || '+91 800-555-0199'}</div></div>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="rf-card p-4">
                <h5 className="fw-bold mb-3">Send an Inquiry</h5>
                {contactStatus.text && (
                  <div className={`alert alert-${contactStatus.type} small py-2`} role="alert">
                    {contactStatus.text}
                  </div>
                )}
                <form onSubmit={handleContactSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Full Name *</label>
                      <input className="form-control" value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Email *</label>
                      <input type="email" className="form-control" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Phone</label>
                      <input className="form-control" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Company</label>
                      <input className="form-control" value={contactForm.company} onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Subject *</label>
                      <input className="form-control" value={contactForm.subject} onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })} required />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Message *</label>
                      <textarea className="form-control" rows={3} value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} required />
                    </div>
                    <div className="col-12">
                      <button type="submit" className="btn btn-primary px-4 fw-semibold" disabled={sendingContact}>
                        {sendingContact ? 'Sending...' : 'Send Message'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
