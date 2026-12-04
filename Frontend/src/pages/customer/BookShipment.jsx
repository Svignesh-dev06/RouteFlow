import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { bookShipment, getAvailableProviders, getMyAddresses } from '../../services/customerPortalService';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

const SERVICE_TYPES = [
  { id: 'standard', label: 'Standard Ground', desc: '3–4 business days', icon: 'bi-truck' },
  { id: 'express', label: 'Express Priority', desc: '1–2 business days', icon: 'bi-lightning-charge-fill' },
  { id: 'freight', label: 'Commercial Freight', desc: 'Heavy & palletized cargo', icon: 'bi-boxes' },
  { id: 'cold_chain', label: 'Cold Chain', desc: 'Temperature controlled', icon: 'bi-snow' },
];

export default function BookShipment() {
  const [searchParams] = useSearchParams();
  const initialProvider = searchParams.get('provider') || '';
  const navigate = useNavigate();
  const [providers, setProviders] = useState([]);
  const [pricing, setPricing] = useState({ standardRatePerKg: 45, expressMultiplier: 1.5, freightMultiplier: 1.25, coldChainMultiplier: 1.8 });
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    pickupAddress: '',
    pickupContactName: '',
    pickupContactPhone: '',
    deliveryAddress: '',
    deliveryContactName: '',
    deliveryContactPhone: '',
    serviceType: 'standard',
    packageType: 'parcel',
    weightKg: 5,
    dimensions: '',
    scheduledDate: new Date().toISOString().substring(0, 10),
    providerId: initialProvider,
    description: '',
  });

  useEffect(() => {
    Promise.all([getAvailableProviders(), getMyAddresses()])
      .then(([provRes, addrRes]) => {
        setProviders(provRes.data.data || []);
        if (provRes.data.pricing) setPricing(provRes.data.pricing);
        setAddresses(addrRes.data.data || []);
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load booking options.')))
      .finally(() => setLoading(false));
  }, []);

  const applySavedAddress = (target, addrId) => {
    const found = addresses.find((a) => a._id === addrId);
    if (!found) return;
    const formatted = `${found.addressLine}, ${found.city}${found.state ? `, ${found.state}` : ''} ${found.postalCode || ''}`.trim();
    if (target === 'pickup') {
      setForm((f) => ({
        ...f,
        pickupAddress: formatted,
        pickupContactName: found.contactName,
        pickupContactPhone: found.phone,
      }));
    } else {
      setForm((f) => ({
        ...f,
        deliveryAddress: formatted,
        deliveryContactName: found.contactName,
        deliveryContactPhone: found.phone,
      }));
    }
  };

  const selectedProvider = providers.find((p) => p._id === form.providerId);
  const multiplierMap = {
    standard: 1,
    express: pricing.expressMultiplier || 1.5,
    freight: pricing.freightMultiplier || 1.25,
    cold_chain: pricing.coldChainMultiplier || 1.8,
  };
  const baseRate = selectedProvider?.baseRatePerKg || pricing.standardRatePerKg || 45;
  const estTotal = Math.round(Math.max(Number(form.weightKg) || 1, 0.5) * baseRate * (multiplierMap[form.serviceType] || 1));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await bookShipment({
        ...form,
        weightKg: Number(form.weightKg) || 1,
        providerId: form.providerId || null,
      });
      navigate(`/customer/shipments/${data.data._id}`);
    } catch (err) {
      setError(errorMessage(err, 'Failed to book shipment.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Book a Shipment</h4>
        <p className="text-muted small mb-0">Enter pickup and delivery locations, cargo details, and select a verified logistics provider.</p>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          <div className="col-lg-8">
            {/* Step 1: Addresses */}
            <div className="rf-card p-4 mb-4">
              <h6 className="fw-bold mb-3"><span className="badge bg-primary me-2">1</span>Pickup &amp; Delivery Locations</h6>
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label small fw-semibold mb-0">Pickup Address *</label>
                    {addresses.length > 0 && (
                      <select className="form-select form-select-sm w-auto py-0" defaultValue="" onChange={(e) => applySavedAddress('pickup', e.target.value)}>
                        <option value="" disabled>Use saved...</option>
                        {addresses.map((a) => <option key={a._id} value={a._id}>{a.label} ({a.city})</option>)}
                      </select>
                    )}
                  </div>
                  <textarea className="form-control form-control-sm mb-2" rows={2} placeholder="Street, city, state, PIN" value={form.pickupAddress} onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })} required />
                  <div className="row g-2">
                    <div className="col-6"><input className="form-control form-control-sm" placeholder="Sender Name" value={form.pickupContactName} onChange={(e) => setForm({ ...form, pickupContactName: e.target.value })} /></div>
                    <div className="col-6"><input className="form-control form-control-sm" placeholder="Sender Phone" value={form.pickupContactPhone} onChange={(e) => setForm({ ...form, pickupContactPhone: e.target.value })} /></div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label small fw-semibold mb-0">Delivery Address *</label>
                    {addresses.length > 0 && (
                      <select className="form-select form-select-sm w-auto py-0" defaultValue="" onChange={(e) => applySavedAddress('delivery', e.target.value)}>
                        <option value="" disabled>Use saved...</option>
                        {addresses.map((a) => <option key={a._id} value={a._id}>{a.label} ({a.city})</option>)}
                      </select>
                    )}
                  </div>
                  <textarea className="form-control form-control-sm mb-2" rows={2} placeholder="Street, city, state, PIN" value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} required />
                  <div className="row g-2">
                    <div className="col-6"><input className="form-control form-control-sm" placeholder="Recipient Name" value={form.deliveryContactName} onChange={(e) => setForm({ ...form, deliveryContactName: e.target.value })} /></div>
                    <div className="col-6"><input className="form-control form-control-sm" placeholder="Recipient Phone" value={form.deliveryContactPhone} onChange={(e) => setForm({ ...form, deliveryContactPhone: e.target.value })} /></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Cargo & Service Type */}
            <div className="rf-card p-4 mb-4">
              <h6 className="fw-bold mb-3"><span className="badge bg-primary me-2">2</span>Service Level &amp; Package Details</h6>
              <div className="row g-2 mb-3">
                {SERVICE_TYPES.map((s) => (
                  <div className="col-sm-6 col-md-3" key={s.id}>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, serviceType: s.id })}
                      className={`btn w-100 text-start p-3 rounded border h-100 ${
                        form.serviceType === s.id ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                    >
                      <i className={`bi ${s.icon} fs-5 d-block mb-1`} />
                      <div className="fw-bold small">{s.label}</div>
                      <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>{s.desc}</div>
                    </button>
                  </div>
                ))}
              </div>

              <div className="row g-3">
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Weight (kg) *</label>
                  <input type="number" step="0.5" min="0.5" className="form-control form-control-sm" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} required />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Package Type</label>
                  <select className="form-select form-select-sm" value={form.packageType} onChange={(e) => setForm({ ...form, packageType: e.target.value })}>
                    <option value="parcel">Parcel / Box</option>
                    <option value="document">Document</option>
                    <option value="pallet">Pallet</option>
                    <option value="crate">Industrial Crate</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Dimensions (L×W×H)</label>
                  <input className="form-control form-control-sm" placeholder="e.g. 40x30x25 cm" value={form.dimensions} onChange={(e) => setForm({ ...form, dimensions: e.target.value })} />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Pickup Date</label>
                  <input type="date" className="form-control form-control-sm" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Cargo Description / Handling Notes</label>
                  <textarea className="form-control form-control-sm" rows={2} placeholder="Fragile electronics, handling instructions, etc." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Step 3: Available Logistics Providers */}
            <div className="rf-card p-4">
              <h6 className="fw-bold mb-1"><span className="badge bg-primary me-2">3</span>Choose Logistics Provider</h6>
              <p className="text-muted small mb-3">Select an approved carrier below, or leave unassigned to broadcast to the RouteFlow carrier network.</p>

              <div className="d-grid gap-2">
                <label className={`p-3 rounded border d-flex justify-content-between align-items-center ${form.providerId === '' ? 'border-primary bg-primary-subtle bg-opacity-25' : ''}`} style={{ cursor: 'pointer' }}>
                  <div className="d-flex align-items-center gap-3">
                    <input type="radio" name="provider" checked={form.providerId === ''} onChange={() => setForm({ ...form, providerId: '' })} />
                    <div>
                      <div className="fw-semibold small">Auto-Match / Open Network Request</div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>Any approved logistics provider can accept and fulfill your shipment.</div>
                    </div>
                  </div>
                  <span className="badge bg-secondary-subtle text-secondary">₹{pricing.standardRatePerKg}/kg base</span>
                </label>

                {providers.map((p) => {
                  const pCost = Math.round(Math.max(Number(form.weightKg) || 1, 0.5) * (p.baseRatePerKg || 45) * (multiplierMap[form.serviceType] || 1));
                  return (
                    <label
                      key={p._id}
                      className={`p-3 rounded border d-flex justify-content-between align-items-center flex-wrap gap-2 ${
                        form.providerId === p._id ? 'border-primary bg-primary-subtle bg-opacity-25' : ''
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="d-flex align-items-center gap-3">
                        <input type="radio" name="provider" checked={form.providerId === p._id} onChange={() => setForm({ ...form, providerId: p._id })} />
                        <div>
                          <div className="fw-bold small">{p.companyName}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {p.city}{p.state ? `, ${p.state}` : ''} &bull; Services: {(p.serviceTypes || []).join(', ')}
                          </div>
                        </div>
                      </div>
                      <div className="text-end">
                        <div className="fw-bold text-primary">₹{pCost}</div>
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>₹{p.baseRatePerKg}/kg</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Booking Summary Sidebar */}
          <div className="col-lg-4">
            <div className="rf-card p-4 position-sticky" style={{ top: 84 }}>
              <h6 className="fw-bold pb-2 border-bottom mb-3">Booking Summary</h6>
              <div className="d-grid gap-2 small mb-3">
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Service Type</span>
                  <span className="fw-semibold text-capitalize">{form.serviceType.replace(/_/g, ' ')}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Package Weight</span>
                  <span className="fw-semibold">{form.weightKg || 1} kg</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Carrier</span>
                  <span className="fw-semibold">{selectedProvider?.companyName || 'Open Network'}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Base Rate</span>
                  <span>₹{baseRate}/kg</span>
                </div>
              </div>

              <div className="p-3 rounded-3 bg-light d-flex justify-content-between align-items-center mb-4">
                <span className="fw-semibold">Estimated Total</span>
                <span className="fs-4 fw-bold text-primary">₹{estTotal}</span>
              </div>

              <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={submitting}>
                {submitting ? 'Confirming Booking...' : 'Confirm & Book Shipment'}
              </button>
              <p className="text-muted text-center mt-2 mb-0" style={{ fontSize: '0.74rem' }}>
                A unique tracking ID will be generated immediately after booking.
              </p>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}
