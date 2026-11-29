import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminUpdateShipment, getAdminProviders, getAdminShipments } from '../../services/adminService';
import { deleteShipment } from '../../services/shipmentService';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentTimeline from '../../components/common/ShipmentTimeline';
import Loader from '../../components/common/Loader';
import ConfirmModal from '../../components/common/ConfirmModal';
import errorMessage from '../../services/errorMessage';

const STATUSES = ['pending', 'accepted', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'rejected'];

export default function AdminShipments() {
  const [searchParams] = useSearchParams();
  const [shipments, setShipments] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState({ provider: '', status: '', currentLocation: '', note: '' });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([getAdminShipments(), getAdminProviders({ status: 'approved' })])
      .then(([sRes, pRes]) => {
        setShipments(sRes.data.data || []);
        setProviders(pRes.data.data || []);
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load shipments.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    Promise.all([getAdminShipments(), getAdminProviders({ status: 'approved' })])
      .then(([sRes, pRes]) => {
        setShipments(sRes.data.data || []);
        setProviders(pRes.data.data || []);
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load shipments.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = shipments.filter((s) => {
    const matchSearch = [s.trackingId, s.customer?.name, s.provider?.companyName, s.pickupAddress, s.deliveryAddress]
      .some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      provider: s.provider?._id || '',
      status: s.status,
      currentLocation: s.currentLocation || '',
      note: '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateShipment(editing._id, {
        provider: form.provider || null,
        status: form.status,
        currentLocation: form.currentLocation,
        note: form.note,
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to update shipment.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteShipment(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete shipment.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Platform Shipments Monitor</h4>
        <p className="text-muted small mb-0">Monitor all bookings, carrier assignments, and delivery statuses across RouteFlow.</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-card card">
        <div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <strong className="small">All Shipments ({filtered.length})</strong>
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-select form-select-sm" style={{ width: 165 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              {STATUSES.map((st) => <option key={st} value={st} className="text-capitalize">{st.replace(/_/g, ' ')}</option>)}
            </select>
            <input className="form-control form-control-sm search-box" placeholder="Search tracking, customer, carrier..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? (
            <div className="empty-state"><i className="bi bi-box-seam d-block" />No shipments found</div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Provider</th>
                  <th>Pickup → Delivery</th>
                  <th>Status</th>
                  <th>Value</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary fw-semibold">{s.trackingId}</code></td>
                    <td className="small">{s.customer?.name || '—'}</td>
                    <td className="small">{s.provider?.companyName || <span className="text-muted">Unassigned</span>}</td>
                    <td className="small">
                      <div className="text-truncate" style={{ maxWidth: 210 }}>{s.pickupAddress}</div>
                      <div className="text-muted text-truncate" style={{ maxWidth: 210 }}>→ {s.deliveryAddress}</div>
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="small fw-semibold">₹{s.estimatedCost || 0}</td>
                    <td>
                      <div className="d-flex gap-1">
                        <button className="btn btn-outline-primary action-btn" onClick={() => openEdit(s)}>Manage</button>
                        <button className="btn btn-outline-secondary action-btn" onClick={() => setViewing(s)}>Timeline</button>
                        <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteId(s._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {editing && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Manage {editing.trackingId}</h5><button className="btn-close" onClick={() => setEditing(null)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Assign Approved Provider</label>
                    <select className="form-select form-select-sm" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
                      <option value="">— Unassigned —</option>
                      {providers.map((p) => <option key={p._id} value={p._id}>{p.companyName} ({p.city})</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Status</label>
                    <select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      {STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Current Location</label>
                    <input className="form-control form-control-sm" value={form.currentLocation} onChange={(e) => setForm({ ...form, currentLocation: e.target.value })} />
                  </div>
                  <div className="mb-0">
                    <label className="form-label small fw-semibold">Admin Note</label>
                    <input className="form-control form-control-sm" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {viewing && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Timeline: {viewing.trackingId}</h5><button className="btn-close" onClick={() => setViewing(null)} /></div>
              <div className="modal-body"><ShipmentTimeline status={viewing.status} timeline={viewing.timeline} /></div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={!!deleteId} title="Delete Shipment" message="Delete this shipment permanently?" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} loading={deleting} />
    </>
  );
}
