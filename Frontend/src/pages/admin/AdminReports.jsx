import { useEffect, useState } from 'react';
import { getAdminReportsData, updateInquiryAdmin, updateTicketAdmin } from '../../services/adminService';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

const exportCsv = (filename, headers, rows) => {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export default function AdminReports() {
  const [data, setData] = useState({ tickets: [], inquiries: [], providers: [], shipments: [] });
  const [tab, setTab] = useState('shipments');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replyTicket, setReplyTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('in_progress');

  const load = () => {
    setLoading(true);
    getAdminReportsData()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load reports data.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getAdminReportsData()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load reports data.')))
      .finally(() => setLoading(false));
  }, []);

  const handleTicketUpdate = async (e) => {
    e.preventDefault();
    if (!replyTicket) return;
    try {
      await updateTicketAdmin(replyTicket._id, { status: replyStatus, reply: replyText });
      setReplyTicket(null);
      setReplyText('');
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to update ticket.'));
    }
  };

  const handleInquiryStatus = async (id, status) => {
    try {
      await updateInquiryAdmin(id, { status });
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to update inquiry status.'));
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-1">Reports, Support &amp; Inquiries</h4>
          <p className="text-muted small mb-0">Export operational CSV reports, resolve support tickets, and manage contact inquiries.</p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={() =>
              exportCsv(
                'routeflow-shipments-report.csv',
                ['Tracking ID', 'Customer', 'Provider', 'Status', 'Service', 'Weight (kg)', 'Est. Cost', 'Created At'],
                data.shipments.map((s) => [
                  s.trackingId,
                  s.customer?.name || '',
                  s.provider?.companyName || 'Unassigned',
                  s.status,
                  s.serviceType,
                  s.weightKg,
                  s.estimatedCost,
                  new Date(s.createdAt).toISOString(),
                ])
              )
            }
          >
            <i className="bi bi-download me-1" />Export Shipments CSV
          </button>
          <button
            className="btn btn-outline-secondary btn-sm"
            onClick={() =>
              exportCsv(
                'routeflow-providers-report.csv',
                ['Company', 'Contact', 'Email', 'Phone', 'City', 'Status', 'Rate/kg'],
                data.providers.map((p) => [p.companyName, p.contactName, p.email, p.phone, p.city, p.status, p.baseRatePerKg])
              )
            }
          >
            <i className="bi bi-download me-1" />Export Providers CSV
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <ul className="nav nav-pills mb-3 gap-2">
        {[
          { id: 'shipments', label: `Shipments Ledger (${data.shipments.length})` },
          { id: 'tickets', label: `Support Tickets (${data.tickets.length})` },
          { id: 'inquiries', label: `Contact Inquiries (${data.inquiries.length})` },
        ].map((t) => (
          <li className="nav-item" key={t.id}>
            <button className={`nav-link btn-sm ${tab === t.id ? 'active' : 'bg-white border text-dark'}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      {tab === 'shipments' && (
        <div className="table-card card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead><tr><th>Tracking ID</th><th>Customer</th><th>Provider</th><th>Service</th><th>Weight</th><th>Value</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {data.shipments.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary">{s.trackingId}</code></td>
                    <td className="small">{s.customer?.name || '—'}</td>
                    <td className="small">{s.provider?.companyName || 'Unassigned'}</td>
                    <td className="small text-capitalize">{s.serviceType?.replace(/_/g, ' ')}</td>
                    <td className="small">{s.weightKg} kg</td>
                    <td className="small fw-semibold">₹{s.estimatedCost || 0}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="small text-muted">{new Date(s.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="table-card card">
          <div className="table-responsive">
            {data.tickets.length === 0 ? (
              <div className="empty-state">No customer support tickets yet.</div>
            ) : (
              <table className="table table-hover mb-0">
                <thead><tr><th>Ticket</th><th>Customer</th><th>Subject</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {data.tickets.map((t) => (
                    <tr key={t._id}>
                      <td><code className="text-primary">{t.ticketNumber}</code></td>
                      <td className="small">{t.user?.name || '—'}<div className="text-muted">{t.user?.email}</div></td>
                      <td className="small fw-semibold">{t.subject}</td>
                      <td className="small text-capitalize">{t.priority}</td>
                      <td><StatusBadge status={t.status} /></td>
                      <td>
                        <button
                          className="btn btn-outline-primary action-btn"
                          onClick={() => { setReplyTicket(t); setReplyStatus(t.status); setReplyText(''); }}
                        >
                          Respond
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'inquiries' && (
        <div className="table-card card">
          <div className="table-responsive">
            {data.inquiries.length === 0 ? (
              <div className="empty-state">No public contact inquiries yet.</div>
            ) : (
              <table className="table table-hover mb-0">
                <thead><tr><th>Sender</th><th>Subject &amp; Message</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {data.inquiries.map((inq) => (
                    <tr key={inq._id}>
                      <td className="small">
                        <div className="fw-semibold">{inq.name}</div>
                        <div className="text-muted">{inq.email}</div>
                      </td>
                      <td className="small" style={{ maxWidth: 360 }}>
                        <div className="fw-semibold">{inq.subject}</div>
                        <div className="text-muted">{inq.message}</div>
                      </td>
                      <td><StatusBadge status={inq.status} /></td>
                      <td>
                        <select className="form-select form-select-sm w-auto" value={inq.status} onChange={(e) => handleInquiryStatus(inq._id, e.target.value)}>
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {replyTicket && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Ticket {replyTicket.ticketNumber}</h5><button className="btn-close" onClick={() => setReplyTicket(null)} /></div>
              <form onSubmit={handleTicketUpdate}>
                <div className="modal-body">
                  <div className="mb-3 small bg-light p-2 rounded">
                    <strong>Latest message:</strong> {replyTicket.messages?.[replyTicket.messages.length - 1]?.text}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Status</label>
                    <select className="form-select form-select-sm" value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <div className="mb-0">
                    <label className="form-label small fw-semibold">Admin Reply</label>
                    <textarea className="form-control form-control-sm" rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Type response to customer..." />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReplyTicket(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm">Update Ticket</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
