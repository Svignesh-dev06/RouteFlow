import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  acceptQuotation,
  declineQuotationCustomer,
  getAvailableProviders,
  getCustomerQuotations,
  requestQuotation,
} from '../../services/customerPortalService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import FormField from '../../components/common/FormField';
import ErrorState from '../../components/common/ErrorState';
import errorMessage from '../../services/errorMessage';

export default function CustomerQuotations() {
  const [searchParams] = useSearchParams();
  const initialProvider = searchParams.get('provider') || '';

  const [quotations, setQuotations] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(!!initialProvider);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [form, setForm] = useState({
    providerId: initialProvider,
    pickupAddress: '',
    deliveryAddress: '',
    serviceType: 'freight',
    cargoType: 'Commercial cargo',
    weightKg: 250,
    dimensions: '',
    preferredDate: '',
    notes: '',
  });

  const load = () => {
    setLoading(true);
    Promise.all([getCustomerQuotations(), getAvailableProviders()])
      .then(([qRes, pRes]) => {
        setQuotations(qRes.data.data || []);
        const provs = pRes.data.data || [];
        setProviders(provs);
        setForm((f) => ({ ...f, providerId: f.providerId || provs[0]?._id || '' }));
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load quotations.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    Promise.all([getCustomerQuotations(), getAvailableProviders()])
      .then(([qRes, pRes]) => {
        if (!active) return;
        setQuotations(qRes.data.data || []);
        const provs = pRes.data.data || [];
        setProviders(provs);
        setForm((f) => ({ ...f, providerId: f.providerId || provs[0]?._id || '' }));
      })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load quotations.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      await requestQuotation({ ...form, weightKg: Number(form.weightKg) });
      setShowModal(false);
      setSuccessMsg('Quotation request submitted to provider.');
      setForm((f) => ({ ...f, pickupAddress: '', deliveryAddress: '', notes: '' }));
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to request quotation.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAccept = async (id) => {
    setBusyId(id);
    setError('');
    try {
      const { data } = await acceptQuotation(id);
      setSuccessMsg(data.message);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to accept quotation.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (id) => {
    setBusyId(id);
    try {
      await declineQuotationCustomer(id);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to decline quotation.'));
    } finally {
      setBusyId(null);
    }
  };

  const filtered = quotations.filter((q) =>
    [q.quoteNumber, q.provider?.companyName, q.pickupAddress, q.deliveryAddress]
      .some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

  const columns = [
    { key: 'quoteNumber', label: 'Quote #', render: (q) => <code className="text-primary fw-semibold">{q.quoteNumber}</code> },
    { key: 'provider', label: 'Provider', render: (q) => <span className="fw-semibold small">{q.provider?.companyName || '—'}</span> },
    {
      key: 'lane',
      label: 'Route',
      render: (q) => (
        <div className="small">
          <div className="text-truncate" style={{ maxWidth: 210 }}>{q.pickupAddress}</div>
          <div className="text-muted text-truncate" style={{ maxWidth: 210 }}>→ {q.deliveryAddress}</div>
        </div>
      ),
    },
    { key: 'cargo', label: 'Cargo', render: (q) => <span className="small">{q.weightKg} kg &bull; <span className="text-capitalize">{q.serviceType?.replace(/_/g, ' ')}</span></span> },
    {
      key: 'quotedAmount',
      label: 'Quoted Price',
      render: (q) => (q.quotedAmount ? <strong className="text-primary">₹{q.quotedAmount.toLocaleString()}</strong> : <span className="text-muted small">Pending quote</span>),
    },
    { key: 'status', label: 'Status', render: (q) => <StatusBadge status={q.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (q) => (
        <div className="d-flex gap-1">
          {q.status === 'quoted' && (
            <>
              <button type="button" className="btn btn-success action-btn" disabled={busyId === q._id} onClick={() => handleAccept(q._id)}>
                Accept &amp; Book
              </button>
              <button type="button" className="btn btn-outline-danger action-btn" disabled={busyId === q._id} onClick={() => handleDecline(q._id)}>
                Decline
              </button>
            </>
          )}
          {q.convertedShipment && (
            <Link to={`/customer/shipments/${q.convertedShipment._id}`} className="btn btn-outline-primary action-btn">
              View Shipment
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Freight Proposals"
        title="Freight Quotations"
        subtitle="Request custom rate quotes for heavy or specialized freight and convert approved quotes directly into shipments."
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <i className="bi bi-plus-lg me-1" />Request Quote
          </button>
        }
      />

      <ErrorState message={error} />
      {successMsg && <div className="alert alert-success py-2 small">{successMsg}</div>}

      <DataTable
        title="Your Quotation Requests"
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search quote #, provider, or city..."
        emptyIcon="bi-file-earmark-text"
        emptyTitle="No quotation requests yet"
        emptyMessage="Request a custom freight proposal from any approved carrier."
        emptyAction={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            Request First Quote
          </button>
        }
      />

      <Modal
        show={showModal}
        title="Request Freight Quotation"
        size="lg"
        onClose={() => setShowModal(false)}
      >
        <form onSubmit={handleRequest}>
          <div className="row g-3">
            <FormField label="Logistics Provider" required className="col-md-6">
              <select className="form-select form-select-sm" value={form.providerId} onChange={(e) => setForm({ ...form, providerId: e.target.value })} required>
                <option value="">Select approved provider</option>
                {providers.map((p) => (
                  <option key={p._id} value={p._id}>{p.companyName} ({p.city || 'Regional'})</option>
                ))}
              </select>
            </FormField>
            <FormField label="Service Type" className="col-md-6">
              <select className="form-select form-select-sm" value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })}>
                <option value="freight">Commercial Freight / FTL</option>
                <option value="standard">Standard Ground</option>
                <option value="express">Express Priority</option>
                <option value="cold_chain">Cold Chain</option>
              </select>
            </FormField>
            <FormField label="Pickup Address" required className="col-md-6">
              <textarea className="form-control form-control-sm" rows={2} value={form.pickupAddress} onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })} required />
            </FormField>
            <FormField label="Delivery Address" required className="col-md-6">
              <textarea className="form-control form-control-sm" rows={2} value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} required />
            </FormField>
            <FormField label="Cargo Weight (kg)" required className="col-md-4">
              <input type="number" step="0.5" min="0.5" className="form-control form-control-sm" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} required />
            </FormField>
            <FormField label="Cargo Type" className="col-md-4">
              <input className="form-control form-control-sm" value={form.cargoType} onChange={(e) => setForm({ ...form, cargoType: e.target.value })} />
            </FormField>
            <FormField label="Preferred Dispatch Date" className="col-md-4">
              <input type="date" className="form-control form-control-sm" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} />
            </FormField>
            <FormField label="Additional Requirements / Dimensions" className="col-12">
              <textarea className="form-control form-control-sm" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Forklift needed at dock, pallet count, etc." />
            </FormField>
            <div className="col-12 d-flex justify-content-end gap-2 pt-2">
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Submitting...' : 'Submit Quote Request'}</button>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
