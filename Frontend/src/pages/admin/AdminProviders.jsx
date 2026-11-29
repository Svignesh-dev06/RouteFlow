import { useEffect, useState, useCallback } from 'react';
import { approveProvider, getAdminProviders, rejectProvider, suspendProvider } from '../../services/adminService';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function AdminProviders() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [actionModal, setActionModal] = useState(null); // { type: 'reject'|'suspend', provider }
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    getAdminProviders({ status: statusFilter || undefined, search: search || undefined })
      .then(({ data }) => setProviders(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load providers.')))
      .finally(() => setLoading(false));
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    getAdminProviders({ status: statusFilter || undefined, search: search || undefined })
      .then(({ data }) => { if (active) setProviders(data.data || []); })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load providers.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, search]);

  const handleApprove = async (id) => {
    setBusyId(id);
    try {
      await approveProvider(id);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to approve provider.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReasonSubmit = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setBusyId(actionModal.provider._id);
    try {
      if (actionModal.type === 'reject') {
        await rejectProvider(actionModal.provider._id, reason);
      } else {
        await suspendProvider(actionModal.provider._id, reason);
      }
      setActionModal(null);
      setReason('');
      load();
    } catch (err) {
      setError(errorMessage(err, 'Action failed.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Logistics Providers &amp; Approvals</h4>
        <p className="text-muted small mb-0">Verify provider credentials, approve pending applications, and monitor fleet metrics.</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-card card">
        <div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <div className="d-flex gap-2 flex-wrap">
            {['', 'pending', 'approved', 'rejected', 'suspended'].map((st) => (
              <button
                key={st || 'all'}
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-outline-secondary'} text-capitalize`}
                onClick={() => setStatusFilter(st)}
              >
                {st || 'All'}
              </button>
            ))}
          </div>
          <input className="form-control form-control-sm search-box" placeholder="Search company or city..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="table-responsive">
          {loading ? <Loader /> : providers.length === 0 ? (
            <div className="empty-state"><i className="bi bi-building d-block" />No logistics providers found</div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact &amp; Location</th>
                  <th>License &amp; Rate</th>
                  <th>Fleet / Shipments</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {providers.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="fw-bold">{p.companyName}</div>
                      <div className="text-muted small">{(p.serviceTypes || []).join(', ')}</div>
                    </td>
                    <td className="small">
                      <div>{p.contactName} &bull; {p.phone}</div>
                      <div className="text-muted">{p.email} &bull; {p.city || '—'}</div>
                    </td>
                    <td className="small">
                      <div>Lic: {p.licenseNumber || 'N/A'}</div>
                      <div className="text-primary fw-semibold">₹{p.baseRatePerKg}/kg</div>
                    </td>
                    <td className="small">
                      <span>{p.driversCount || 0} drivers, {p.vehiclesCount || 0} vehicles</span>
                      <div className="text-muted">{p.shipmentsCount || 0} shipments</div>
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                      {p.rejectionReason && <div className="text-muted mt-1" style={{ fontSize: '0.72rem', maxWidth: 180 }}>{p.rejectionReason}</div>}
                    </td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap">
                        {p.status !== 'approved' && (
                          <button className="btn btn-success action-btn" disabled={busyId === p._id} onClick={() => handleApprove(p._id)}>
                            Approve
                          </button>
                        )}
                        {p.status === 'pending' && (
                          <button className="btn btn-outline-danger action-btn" disabled={busyId === p._id} onClick={() => { setActionModal({ type: 'reject', provider: p }); setReason(''); }}>
                            Reject
                          </button>
                        )}
                        {p.status === 'approved' && (
                          <button className="btn btn-outline-warning action-btn" disabled={busyId === p._id} onClick={() => { setActionModal({ type: 'suspend', provider: p }); setReason(''); }}>
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {actionModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title text-capitalize">{actionModal.type} Provider: {actionModal.provider.companyName}</h5>
                <button className="btn-close" onClick={() => setActionModal(null)} />
              </div>
              <form onSubmit={handleReasonSubmit}>
                <div className="modal-body">
                  <label className="form-label small fw-semibold">Reason *</label>
                  <textarea className="form-control form-control-sm" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActionModal(null)}>Cancel</button>
                  <button type="submit" className="btn btn-danger btn-sm">Confirm</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
