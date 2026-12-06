import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPublicProviders, getPublicStats, submitContactInquiry } from '../../services/publicService';
import { useAuth } from '../../context/useAuth';
import errorMessage from '../../services/errorMessage';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import BrandLoader from '../../components/common/BrandLoader';
import { FAQS } from '../../data/faqs';
import customerSupportImage from '../../New-Hero-Images/Gemini_Generated_Image_9rdrd19rdrd19rdr.png';
import optimizedRoutesImage from '../../New-Hero-Images/Gemini_Generated_Image_bo5hfbbo5hfbbo5h.png';
import protectedCargoImage from '../../New-Hero-Images/Gemini_Generated_Image_dzxqvgdzxqvgdzxq.png';
import onTimeDeliveryImage from '../../New-Hero-Images/Gemini_Generated_Image_wvwd2hwvwd2hwvwd.png';
import serviceImage from '../../services/service.avif';

const SERVICES = [
  {
    icon: 'bi-truck',
    title: 'Commercial Freight & FTL',
    desc: 'Full and partial truckload capacity across regional and national freight corridors with verified carriers.',
    image: '/images/trucks/heavy-freight-truck.webp',
    alt: 'Heavy-duty semi-truck transporting commercial freight on an interstate highway',
  },
  {
    icon: 'bi-box-seam',
    title: 'Warehouse & Pallet Operations',
    desc: 'Structured dock loading, palletized cargo staging, and inventory handoff across distribution centers.',
    image: '/images/warehouse/warehouse-interior.webp',
    alt: 'Forklift operating inside a modern high-rack distribution warehouse',
  },
  {
    icon: 'bi-lightning-charge-fill',
    title: 'Loading & Last-Mile Unloading',
    desc: 'Coordinated forklift loading, linehaul transit, and proof-of-delivery capture at destination.',
    image: '/images/loading/loading-operations.webp',
    alt: 'Forklift loading palletized freight into a transport trailer',
  },
];

const VEHICLE_CATEGORIES = [
  {
    title: 'Heavy Freight Semi-Trucks',
    capacity: '18 – 35 Tons',
    useCase: 'Long-haul interstate cargo and multi-pallet B2B contracts',
    image: '/images/trucks/heavy-freight-truck.webp',
    alt: 'Heavy freight truck hauling commercial trailer on highway',
  },
  {
    title: 'Intermodal Container Trucks',
    capacity: '20ft / 40ft Containers',
    useCase: 'Port drayage, bonded customs freight, and sealed industrial loads',
    image: '/images/trucks/container-truck.webp',
    alt: 'Container truck positioned beside intermodal shipping containers at a freight terminal',
  },
  {
    title: 'Flatbed & Heavy Equipment',
    capacity: '12 – 28 Tons',
    useCase: 'Machinery, steel coils, construction material, and oversized cargo',
    image: '/images/trucks/flatbed-cargo-truck.webp',
    alt: 'Open-deck flatbed truck loaded with strapped industrial cargo',
  },
  {
    title: 'Commercial Delivery Vans',
    capacity: '1 – 3.5 Tons',
    useCase: 'Regional distribution, express parcels, and urban last-mile runs',
    image: '/images/vehicles/delivery-van.webp',
    alt: 'Stacked parcel boxes organized inside a commercial delivery van',
  },
];

const HERO_IMAGES = [
  {
    id: 'optimized-routes',
    src: optimizedRoutesImage,
    alt: 'Faster, optimized freight routes',
  },
  {
    id: 'protected-cargo',
    src: protectedCargoImage,
    alt: 'Safer, protected cargo',
  },
  {
    id: 'on-time-delivery',
    src: onTimeDeliveryImage,
    alt: 'On-time, predictable delivery',
  },
  {
    id: 'customer-support',
    src: customerSupportImage,
    alt: '24/7 customer support',
  },
];

const ODOMETER_DIGITS = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

function StatValue({ value }) {
  const numericValue = Number(value);
  const displayValue = Number.isFinite(numericValue) ? numericValue.toLocaleString() : value;
  const statValueRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = statValueRef.current;
    if (!node) return undefined;

    if (!('IntersectionObserver' in window)) {
      const frame = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px 120px 0px', threshold: 0.1 });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!Number.isSafeInteger(numericValue) || numericValue < 0) {
    return <div ref={statValueRef} className="fs-4 fw-bold">{displayValue}</div>;
  }

  const prefixDigitCount = Math.max(0, 3 - String(numericValue).length);
  const rollingValue = `${'0'.repeat(prefixDigitCount)}${displayValue}`;

  return (
    <div ref={statValueRef} className="fs-4 fw-bold">
      <span className="visually-hidden">{displayValue}</span>
      <span className={`stat-odometer${isVisible ? ' is-visible' : ''}`} aria-hidden="true">
        {[...rollingValue].map((character, index) => {
          if (character < '0' || character > '9') {
            return <span className="stat-odometer-separator" key={`${character}-${index}`}>{character}</span>;
          }

          const digit = Number(character);
          const delay = (rollingValue.length - index - 1) * 60;
          return (
            <span
              className={`stat-odometer-digit${index < prefixDigitCount ? ' stat-odometer-leading-zero' : ''}`}
              key={`${character}-${index}`}
              style={{ '--collapse-delay': `${1400 + delay}ms` }}
            >
              <span
                className="stat-odometer-reel"
                style={{
                  '--digit-target': `${(digit - 9) * 10}%`,
                  '--digit-delay': `${delay}ms`,
                }}
              >
                {ODOMETER_DIGITS.map((odometerDigit) => (
                  <span className="stat-odometer-cell" key={odometerDigit}>{odometerDigit}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </div>
  );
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
  const [heroSlide, setHeroSlide] = useState({ activeIndex: 0, previousIndex: null });
  const [imagesLoaded, setImagesLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const preloadImage = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = src;
      });

    const preloadAll = async () => {
      for (const img of HERO_IMAGES) {
        if (!active) return;
        await preloadImage(img.src);
      }
      if (active) setImagesLoaded(true);
    };

    preloadAll();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (HERO_IMAGES.length <= 1) return undefined;
    const interval = window.setInterval(() => {
      setHeroSlide((current) => ({
        previousIndex: current.activeIndex,
        activeIndex: (current.activeIndex + 1) % HERO_IMAGES.length,
      }));
    }, 3000);
    return () => window.clearInterval(interval);
  }, []);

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
  const quoteEstimate =
    quoteProvider && Number.isFinite(parsedQuoteWeight) && parsedQuoteWeight >= 0.5
      ? Math.round(parsedQuoteWeight * (quoteProvider.baseRatePerKg || 45))
      : null;

  if (!imagesLoaded) {
    return (
      <div className="hero-preloader">
        <BrandLoader text="" />
      </div>
    );
  }

  return (
    <>
      {stats?.announcementBanner && (
        <div className="bg-primary text-white text-center py-2 px-3 small fw-medium">
          <i className="bi bi-megaphone me-2" />
          {stats.announcementBanner}
        </div>
      )}

      <div className="hero-carousel">
        <section className="hero-section" aria-label="Freight services">
          <div className="hero-visual">
            <div className="hero-slides">
              {HERO_IMAGES.map((img, idx) => (
                <div
                  className={`hero-slide${heroSlide.activeIndex === idx ? ' active' : ''}${heroSlide.previousIndex === idx ? ' previous' : ''}`}
                  key={img.id}
                >
                  <img src={img.src} alt={img.alt} className="hero-slide-image" loading="eager" />
                </div>
              ))}
            </div>
          </div>
        </section>
        <div className="hero-actions-bar">
          <div className="container hero-actions">
            <div className="hero-action-buttons">
              <button type="button" className="btn btn-primary px-4 py-2" onClick={handleBookCta}>
                <i className="bi bi-box-seam me-2" />Book Transportation
              </button>
              <Link to="/track" className="btn btn-outline-primary px-4 py-2">Track Shipment</Link>
            </div>
            <div className="hero-slider-controls" aria-label="Choose hero image">
              {HERO_IMAGES.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  className={`hero-slider-dot ${heroSlide.activeIndex === idx ? 'active' : ''}`}
                  onClick={() => {
                    setHeroSlide((current) => (
                      idx === current.activeIndex
                        ? current
                        : { previousIndex: current.activeIndex, activeIndex: idx }
                    ));
                  }}
                  aria-label={`Show ${img.alt}`}
                  aria-pressed={heroSlide.activeIndex === idx}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Waybill Lookup */}
      <section id="shipment-tracking" className="tracking-callout" aria-label="Track a shipment">
        <div className="container">
          <div className="tracking-panel">
            <div>
              <div className="fw-bold">Instant Waybill Lookup</div>
              <div className="small text-muted">Track any active or completed shipment with its RouteFlow ID.</div>
            </div>
            <form onSubmit={handleQuickTrack} className="tracking-panel-form">
              <div className="input-group">
                <span className="input-group-text border-end-0 text-primary">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Enter tracking ID (e.g. RF-...)"
                  aria-label="Shipment tracking ID"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary px-4">
                Track
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="public-stat-strip">
        <div className="container">
          <div className="row g-3 text-center">
            {[
              { label: 'Shipments Processed', val: stats?.totalShipments ?? '—', icon: 'bi-box-seam text-primary' },
              { label: 'Successful Deliveries', val: stats?.deliveredShipments ?? '—', icon: 'bi-check2-circle text-success' },
              { label: 'Verified Providers', val: stats?.activeProviders ?? '—', icon: 'bi-building-check text-primary' },
              { label: 'Vehicles & Routes', val: stats ? (stats.totalVehicles ?? 0) + (stats.totalRoutes ?? 0) : '—', icon: 'bi-truck text-warning' },
            ].map((s) => (
              <div className="col-6 col-md-3" key={s.label}>
                <div className="d-flex flex-column align-items-center">
                  <i className={`bi ${s.icon} fs-4 mb-1`} />
                  <StatValue value={s.val} />
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Freight Rate Estimator */}
      <section id="quote-calculator" className="public-section section-soft">
        <div className="container">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-lg-5">
              <span className="section-eyebrow"><i className="bi bi-calculator" />Freight Estimator</span>
              <h2 className="fw-bold mb-3">Preview standard freight rates from approved carriers.</h2>
              <p className="text-muted mb-4">
                Estimate weight-based base pricing using published provider rates, or request a custom freight quotation inside the Customer Portal.
              </p>
              <button type="button" className="btn btn-primary" onClick={handleBookCta}>
                Continue to Booking <i className="bi bi-arrow-right ms-1" />
              </button>
            </div>
            <div className="col-lg-7">
              <div className="quote-calculator-card">
                <div className="quote-calculator-fields">
                  <div>
                    <label className="form-label" htmlFor="quote-provider">Verified Provider</label>
                    <select
                      id="quote-provider"
                      className="form-select"
                      value={quoteProviderId}
                      onChange={(event) => setQuoteProviderId(event.target.value)}
                      disabled={providersLoading || providers.length === 0}
                    >
                      {providersLoading && <option value="">Loading provider rates...</option>}
                      {!providersLoading && providers.length === 0 && (
                        <option value="">{providerError ? 'Provider rates unavailable' : 'No verified providers available'}</option>
                      )}
                      {providers.map((provider) => (
                        <option value={provider._id} key={provider._id}>{provider.companyName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label" htmlFor="quote-weight">Cargo Weight</label>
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
                    <div className="quote-result-label">Estimated Base Freight</div>
                    <div className="quote-result-note">
                      {providersLoading
                        ? 'Loading current provider rates...'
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

      {/* Transportation Services with Real Photography */}
      <section id="services" className="public-section">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 660 }}>
            <span className="section-eyebrow"><i className="bi bi-grid-1x2" />Transportation Services</span>
            <h2 className="fw-bold mb-2">Built for Commercial Freight &amp; Fleet Operations</h2>
            <p className="text-muted">Manage linehaul trucking, warehouse staging, and last-mile delivery from one platform.</p>
          </div>

          <div className="row g-4">
            {SERVICES.map((srv) => (
              <div className="col-md-4" key={srv.title}>
                <div className="rf-card overflow-hidden h-100 d-flex flex-column">
                  <ImageWithFallback
                    src={srv.image}
                    alt={srv.alt}
                    aspectClass="rf-aspect-16x9"
                  />
                  <div className="p-4 flex-grow-1">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <i className={`bi ${srv.icon} text-primary fs-5`} />
                      <h5 className="fw-bold mb-0">{srv.title}</h5>
                    </div>
                    <p className="text-muted small mb-0">{srv.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vehicle Categories */}
      <section id="vehicle-categories" className="public-section section-soft">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
              <span className="section-eyebrow"><i className="bi bi-truck" />Vehicle Categories</span>
              <h2 className="fw-bold mb-1">Right Equipment for Every Load</h2>
              <p className="text-muted mb-0">Approved fleet operators maintain diverse commercial vehicles ready for dispatch.</p>
            </div>
            <Link to="/register" className="btn btn-outline-primary btn-sm">Request Freight Quote</Link>
          </div>

          <div className="row g-4">
            {VEHICLE_CATEGORIES.map((v) => (
              <div className="col-sm-6 col-lg-3" key={v.title}>
                <div className="vehicle-category-card overflow-hidden d-flex flex-column">
                  <ImageWithFallback src={v.image} alt={v.alt} aspectClass="rf-aspect-4x3" />
                  <div className="p-3 flex-grow-1 d-flex flex-column justify-content-between">
                    <div>
                      <span className="badge bg-primary-subtle text-primary mb-2">{v.capacity}</span>
                      <h6 className="fw-bold mb-1">{v.title}</h6>
                      <p className="text-muted small mb-0">{v.useCase}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Operations Photography */}
      <section id="how-it-works" className="public-section">
        <div className="container">
          <div className="row g-5 align-items-center mb-5">
            <div className="col-lg-6">
              <span className="section-eyebrow"><i className="bi bi-diagram-3" />How RouteFlow Works</span>
              <h2 className="fw-bold mb-3">Four Structured Steps from Booking to Proof of Delivery</h2>
              <div className="d-grid gap-3 mt-4">
                {[
                  ['01', 'Request Quote or Book Shipment', 'Customers enter pickup/drop locations, cargo weight, and pick an approved logistics provider.'],
                  ['02', 'Provider Accepts & Dispatches Fleet', 'Approved providers assign drivers, vehicles, and routes—or use smart auto-assignment.'],
                  ['03', 'Driver Executes & Updates Transit', 'Assigned drivers confirm pickup, start trips, and post live location milestones via mobile portal.'],
                  ['04', 'Verified Delivery Proof & Analytics', 'Customers and admins inspect signed POD documents and real-time completion metrics.'],
                ].map(([num, title, desc]) => (
                  <div className="feature-row p-3 d-flex gap-3 align-items-start" key={num}>
                    <span className="badge bg-primary rounded-2 px-2 py-2">{num}</span>
                    <div>
                      <h6 className="fw-bold mb-1">{title}</h6>
                      <p className="text-muted small mb-0">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-6">
              <div className="row g-3">
                <div className="col-6">
                  <div className="rf-card overflow-hidden">
                    <ImageWithFallback src="/images/packaging/pallets-packaging.webp" alt="Commercial shipping cartons staged on pallets" aspectClass="rf-aspect-4x3" />
                    <div className="p-2 px-3 small fw-semibold">Pallet &amp; Parcel Staging</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="rf-card overflow-hidden">
                    <ImageWithFallback src="/images/loading/unloading-operations.webp" alt="Courier unloading boxes from commercial delivery vehicle" aspectClass="rf-aspect-4x3" />
                    <div className="p-2 px-3 small fw-semibold">Dock Unloading</div>
                  </div>
                </div>
                <div className="col-12">
                  <div className="rf-card overflow-hidden">
                    <ImageWithFallback src="/images/banners/freight-corridor.webp" alt="Commercial freight convoy moving along multi-lane logistics corridor" aspectClass="rf-aspect-16x9" />
                    <div className="p-2 px-3 small fw-semibold d-flex justify-content-between">
                      <span>Interstate Freight Transit</span>
                      <span className="text-muted">End-to-end milestone tracking</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Trust, Verification & Active Providers */}
          <div id="roles" className="row g-4 align-items-stretch">
            <div className="col-lg-5">
              <div className="rf-card overflow-hidden h-100 d-flex flex-column">
                <ImageWithFallback src="/images/drivers/delivery-driver.webp" alt="Professional delivery driver handling parcel boxes beside fleet vehicle" aspectClass="rf-aspect-16x9" />
                <div className="p-4 flex-grow-1">
                  <span className="section-eyebrow"><i className="bi bi-shield-check" />Trust &amp; Verification</span>
                  <h5 className="fw-bold mb-2">Verified Carriers &amp; Licensed Drivers</h5>
                  <p className="text-muted small mb-3">
                    Every logistics provider undergoes manual admin verification before accessing operational bookings, ensuring license compliance and fleet accountability.
                  </p>
                  <div className="d-flex flex-wrap gap-2">
                    <Link to="/register?role=provider" className="btn btn-primary btn-sm">Apply as Provider</Link>
                    <Link to="/login?role=driver" className="btn btn-outline-secondary btn-sm">Driver Portal</Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div id="active-lanes" className="rf-card p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-0">Approved Network Carriers</h5>
                    <span className={`badge ${providerError ? 'bg-warning-subtle text-warning-emphasis' : 'bg-success-subtle text-success'}`}>
                      {providersLoading ? 'Loading' : providerError ? 'Unavailable' : `${providers.length} Active`}
                    </span>
                  </div>
                  {providers.length === 0 ? (
                    <div className="empty-state py-4">
                      <i className="bi bi-building" />
                      {providersLoading ? 'Loading approved logistics providers...' : providerError || 'Approved providers appear here for direct booking.'}
                    </div>
                  ) : (
                    <div className="d-grid gap-2">
                      {providers.slice(0, 4).map((p) => (
                        <div key={p._id} className="p-3 rounded border d-flex justify-content-between align-items-center" style={{ background: 'var(--color-surface-subtle)' }}>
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
                </div>

                <div className="mt-3 pt-3 border-top d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <span className="small text-muted">Ready to ship commercial cargo?</span>
                  <Link to="/register" className="btn btn-sm btn-outline-primary">Create Customer Account</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="public-section">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="text-center mb-5">
            <span className="section-eyebrow">FAQ</span>
            <h2 className="fw-bold">Frequently Asked Questions</h2>
          </div>

          <div className="accordion" id="rfFaq">
            {FAQS.slice(0, 4).map((item, idx) => (
              <div className="accordion-item border rounded mb-3 overflow-hidden" key={item.id}>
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
          <div className="text-center mt-3">
            <Link to="/faq" className="btn btn-outline-primary btn-sm px-4">
              Explore all FAQs <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="public-section section-soft">
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-5">
              <span className="section-eyebrow">Contact Operations</span>
              <h2 className="fw-bold mb-3">Talk With Our Logistics Team</h2>
              <p className="text-muted mb-4">
                Have questions about enterprise freight, onboarding your carrier fleet, or platform capabilities? Send us a message directly.
              </p>
              <div className="rf-card overflow-hidden mb-4">
                <ImageWithFallback src={serviceImage} alt="RouteFlow logistics service" aspectClass="rf-aspect-16x9" />
              </div>
              <div className="d-grid gap-2 small">
                <div><i className="bi bi-envelope text-primary me-2" />{stats?.supportEmail || 'support@routeflow.io'}</div>
                <div><i className="bi bi-telephone text-primary me-2" />{stats?.supportPhone || '+91 800-555-0199'}</div>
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
                      <label className="form-label">Full Name *</label>
                      <input className="form-control" value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email *</label>
                      <input type="email" className="form-control" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Phone</label>
                      <input className="form-control" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Company</label>
                      <input className="form-control" value={contactForm.company} onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Subject *</label>
                      <input className="form-control" value={contactForm.subject} onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })} required />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Message *</label>
                      <textarea className="form-control" rows={3} value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} required />
                    </div>
                    <div className="col-12">
                      <button type="submit" className="btn btn-primary px-4" disabled={sendingContact}>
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
