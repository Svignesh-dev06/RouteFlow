import { useEffect, useState } from 'react';
import { declineQuotationProvider, getProviderQuotations, submitProviderQuote } from '../../services/providerPortalService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import FormField from '../../components/common/FormField';
import ErrorState from '../../components/common/ErrorState';
import errorMessage from '../../services/errorMessage';

export default function ProviderQuotations() {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [quoteModal, setQuoteModal] = useState(null);
  const [form, setForm] = useState({ quotedAmount: '', estimatedTransitDays: '3', providerNotes: '' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getProviderQuotations()
      .then(({ data }) => setQuotations(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load quotation requests.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    getProviderQuotations()
      .then(({ data }) => { if (active) setQuotations(data.data || []); })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load quotation requests.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSubmitQuote = async (e) => {
    e.preventDefault();
    if (!quoteModal) return;
    setSaving(true);
    try {
      await submitProviderQuote(quoteModal._id, {
        quotedAmount: Number(form.quotedAmount),
        estimatedTransitDays: Number(form.estimatedTransitDays),
        providerNotes: form.providerNotes,
      });
      setQuoteModal(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to submit quote.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDecline = async (id) => {
    try {
      await declineQuotationProvider(id, 'Capacity unavailable for requested lane');
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to decline quotation.'));
    }
  };

  const filtered = quotations.filter((q) => {
    const matchSearch = [q.quoteNumber, q.customer?.name, q.pickupAddress, q.deliveryAddress]
      .some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || q.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const columns = [
    { key: 'quoteNumber', label: 'Quote #', render: (q) => <code className="text-primary fw-semibold">{q.quoteNumber}</code> },
    {
      key: 'customer',
      label: 'Customer',
      render: (q) => (
        <div className="small">
          <div className="fw-semibold">{q.customer?.name || '—'}</div>
          <div className="text-muted">{q.customer?.company || q.customer?.phone}</div>
        </div>
      ),
    },
    {
      key: 'lane',
      label: 'Pickup → Delivery',
      render: (q) => (
        <div className="small">
          <div className="text-truncate" style={{ maxWidth: 210 }}>{q.pickupAddress}</div>
          <div className="text-muted text-truncate" style={{ maxWidth: 210 }}>→ {q.deliveryAddress}</div>
        </div>
      ),
    },
    { key: 'cargo', label: 'Cargo', render: (q) => <span className="small">{q.weightKg} kg &bull; {q.cargoType}</span> },
    { key: 'quotedAmount', label: 'Quote', render: (q) => (q.quotedAmount ? <strong>₹{q.quotedAmount.toLocaleString()}</strong> : <span className="text-muted small">Not quoted</span>) },
    { key: 'status', label: 'Status', render: (q) => <StatusBadge status={q.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (q) => (
        <div className="d-flex gap-1">
          {['requested', 'quoted'].includes(q.status) && (
            <button
              type="button"
              className="btn btn-primary action-btn"
              onClick={() => {
                setQuoteModal(q);
                setForm({
                  quotedAmount: q.quotedAmount || Math.round(q.weightKg * 45),
                  estimatedTransitDays: q.estimatedTransitDays || '3',
                  providerNotes: q.providerNotes || '',
                });
              }}
            >
              {q.status === 'quoted' ? 'Revise Quote' : 'Send Quote'}
            </button>
          )}
          {q.status === 'requested' && (
            <button type="button" className="btn btn-outline-danger action-btn" onClick={() => handleDecline(q._id)}>
              Decline
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Commercial Proposals"
        title="Quotation Management"
        subtitle="Review incoming freight quote requests and issue binding price proposals to customers."
      />

      <ErrorState message={error} />

      <DataTable
        title="Quotation Queue"
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search quote #, customer, or route..."
        filters={
          <select className="form-select form-select-sm" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="requested">Requested</option>
            <option value="quoted">Quoted</option>
            <option value="accepted">Accepted</option>
            <option value="declined">Declined</option>
          </select>
        }
        emptyIcon="bi-file-earmark-ruled"
        emptyTitle="No quotation requests"
        emptyMessage="Customer freight quote requests assigned to your company will appear here."
      />

      <Modal
        show={!!quoteModal}
        title={quoteModal ? `Submit Freight Quote · ${quoteModal.quoteNumber}` : ''}
        onClose={() => setQuoteModal(null)}
      >
        {quoteModal && (
          <form onSubmit={handleSubmitQuote}>
            <div className="p-3 rounded border mb-3 small" style={{ background: 'var(--color-surface-subtle)' }}>
              <div><strong>Lane:</strong> {quoteModal.pickupAddress} → {quoteModal.deliveryAddress}</div>
              <div><strong>Cargo:</strong> {quoteModal.weightKg} kg ({quoteModal.cargoType})</div>
            </div>
            <div className="row g-3">
              <FormField label="Quoted Total Price (₹)" required className="col-md-6">
                <input type="number" min="1" className="form-control form-control-sm" value={form.quotedAmount} onChange={(e) => setForm({ ...form, quotedAmount: e.target.value })} required />
              </FormField>
              <FormField label="Est. Transit Days" className="col-md-6">
                <input type="number" min="1" className="form-control form-control-sm" value={form.estimatedTransitDays} onChange={(e) => setForm({ ...form, estimatedTransitDays: e.target.value })} />
              </FormField>
              <FormField label="Carrier Notes / Terms" className="col-12">
                <textarea className="form-control form-control-sm" rows={2} value={form.providerNotes} onChange={(e) => setForm({ ...form, providerNotes: e.target.value })} placeholder="Includes loading assistance and standard transit insurance" />
              </FormField>
              <div className="col-12 d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setQuoteModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Sending...' : 'Send Quote'}</button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
