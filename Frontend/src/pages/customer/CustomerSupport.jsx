import { useEffect, useState } from 'react';
import { createMyTicket, getMyShipments, getMyTickets, replyToMyTicket } from '../../services/customerPortalService';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function CustomerSupport() {
  const [tickets, setTickets] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ subject: '', category: 'shipment_issue', priority: 'medium', shipmentId: '', message: '' });
  const [reply, setReply] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([getMyTickets(), getMyShipments()])
      .then(([tRes, sRes]) => {
        const list = tRes.data.data || [];
        setTickets(list);
        setShipments(sRes.data.data || []);
        if (selected) {
          const refreshed = list.find((t) => t._id === selected._id);
          setSelected(refreshed || list[0] || null);
        } else if (list.length > 0) {
          setSelected(list[0]);
        }
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load support tickets.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    Promise.all([getMyTickets(), getMyShipments()])
      .then(([tRes, sRes]) => {
        const list = tRes.data.data || [];
        setTickets(list);
        setShipments(sRes.data.data || []);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load support tickets.')))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await createMyTicket({ ...form, shipmentId: form.shipmentId || null });
      setForm({ subject: '', category: 'shipment_issue', priority: 'medium', shipmentId: '', message: '' });
      setSelected(data.data);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to create ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    try {
      const { data } = await replyToMyTicket(selected._id, reply);
      setReply('');
      setSelected(data.data);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to send reply.'));
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Customer Support</h4>
        <p className="text-muted small mb-0">Open a support ticket or follow up with RouteFlow support.</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="rf-card p-4 mb-4">
            <h6 className="fw-bold mb-3">Create New Support Ticket</h6>
            <form onSubmit={handleCreate}>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Subject *</label>
                <input className="form-control form-control-sm" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">Category</label>
                  <select className="form-select form-select-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="shipment_issue">Shipment Issue</option>
                    <option value="billing">Billing</option>
                    <option value="account">Account</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">Priority</label>
                  <select className="form-select form-select-sm" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Related Shipment (Optional)</label>
                <select className="form-select form-select-sm" value={form.shipmentId} onChange={(e) => setForm({ ...form, shipmentId: e.target.value })}>
                  <option value="">— None —</option>
                  {shipments.map((s) => <option key={s._id} value={s._id}>{s.trackingId} ({s.status})</option>)}
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Message *</label>
                <textarea className="form-control form-control-sm" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-primary btn-sm w-100" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </form>
          </div>

          <div className="rf-card p-3">
            <h6 className="fw-bold mb-2">Your Tickets ({tickets.length})</h6>
            {tickets.length === 0 ? (
              <div className="text-muted small py-3 text-center">No support tickets yet</div>
            ) : (
              <div className="list-group list-group-flush">
                {tickets.map((t) => (
                  <button
                    key={t._id}
                    onClick={() => setSelected(t)}
                    className={`list-group-item list-group-item-action rounded-3 mb-1 border ${selected?._id === t._id ? 'active' : ''}`}
                  >
                    <div className="d-flex justify-content-between align-items-center">
                      <strong className="small">{t.ticketNumber}</strong>
                      <StatusBadge status={t.status} />
                    </div>
                    <div className="small text-truncate mt-1">{t.subject}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-7">
          <div className="rf-card p-4 h-100 d-flex flex-column">
            {!selected ? (
              <div className="empty-state my-auto">
                <i className="bi bi-chat-square-text d-block" />
                Select a ticket to view the conversation.
              </div>
            ) : (
              <>
                <div className="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
                  <div>
                    <div className="text-muted small">{selected.ticketNumber} &bull; {selected.category.replace(/_/g, ' ')}</div>
                    <h5 className="fw-bold mb-0">{selected.subject}</h5>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <div className="flex-grow-1 d-grid gap-3 mb-3" style={{ maxHeight: 380, overflowY: 'auto' }}>
                  {(selected.messages || []).map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-3 ${m.senderRole === 'customer' ? 'bg-primary-subtle ms-4' : 'bg-light me-4'}`}
                    >
                      <div className="d-flex justify-content-between small mb-1">
                        <strong>{m.senderName} ({m.senderRole})</strong>
                        <span className="text-muted">{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="small">{m.text}</div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleReply} className="d-flex gap-2 pt-3 border-top">
                  <input className="form-control form-control-sm" placeholder="Write a follow-up message..." value={reply} onChange={(e) => setReply(e.target.value)} required />
                  <button type="submit" className="btn btn-primary btn-sm px-3">Send</button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
