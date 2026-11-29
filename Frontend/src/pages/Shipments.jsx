import { useEffect, useState } from 'react';
import { getShipments, createShipment, updateShipment, deleteShipment } from '../services/shipmentService';
import { getCustomers } from '../services/customerService';
import { getDrivers } from '../services/driverService';
import { getVehicles } from '../services/vehicleService';
import { getRoutes } from '../services/routeService';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import ConfirmModal from '../components/common/ConfirmModal';
import { useAuth } from '../context/useAuth';

const EMPTY = { customer: '', pickupAddress: '', deliveryAddress: '', route: '', driver: '', vehicle: '', weightKg: '', description: '', scheduledDate: '' };
const statusBadge = { pending: 'warning', picked_up: 'info', in_transit: 'primary', delivered: 'success', cancelled: 'danger' };
const statusLabel = { pending: 'Pending', picked_up: 'Picked Up', in_transit: 'In Transit', delivered: 'Delivered', cancelled: 'Cancelled' };

const fetchShipmentData = () => Promise.all([
  getShipments(), getCustomers(), getDrivers(), getVehicles(), getRoutes(),
]).then(([shipments, customers, drivers, vehicles, routes]) => ({
  shipments: shipments.data.data,
  customers: customers.data.data,
  drivers: drivers.data.data,
  vehicles: vehicles.data.data,
  routes: routes.data.data,
}));

export default function Shipments() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'manager';
  const [shipments, setShipments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showStatus, setShowStatus] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState('');
  const [pageError, setPageError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    setPageError('');
    fetchShipmentData()
      .then(({ shipments: nextShipments, customers: nextCustomers, drivers: nextDrivers, vehicles: nextVehicles, routes: nextRoutes }) => {
        setShipments(nextShipments);
        setCustomers(nextCustomers);
        setDrivers(nextDrivers);
        setVehicles(nextVehicles);
        setRoutes(nextRoutes);
      })
      .catch((error) => setPageError(errorMessage(error, 'Failed to load shipments and assignment options.')))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    fetchShipmentData()
      .then(({ shipments: nextShipments, customers: nextCustomers, drivers: nextDrivers, vehicles: nextVehicles, routes: nextRoutes }) => {
        setShipments(nextShipments);
        setCustomers(nextCustomers);
        setDrivers(nextDrivers);
        setVehicles(nextVehicles);
        setRoutes(nextRoutes);
      })
      .catch((error) => setPageError(errorMessage(error, 'Failed to load shipments and assignment options.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = shipments.filter((s) => {
    const matchSearch = [s.trackingId, s.customer?.name, s.pickupAddress, s.deliveryAddress].some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const openCreate = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (shipment) => {
    setForm({
      customer: shipment.customer?._id || '',
      pickupAddress: shipment.pickupAddress,
      deliveryAddress: shipment.deliveryAddress,
      route: shipment.route?._id || '',
      driver: shipment.driver?._id || '',
      vehicle: shipment.vehicle?._id || '',
      weightKg: shipment.weightKg ?? '',
      description: shipment.description || '',
      scheduledDate: shipment.scheduledDate?.substring(0, 10) || '',
    });
    setEditId(shipment._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true); setFormError('');
    const payload = {
      ...form,
      route: form.route || null,
      driver: form.driver || null,
      vehicle: form.vehicle || null,
      weightKg: form.weightKg === '' ? 0 : Number(form.weightKg),
      scheduledDate: form.scheduledDate || null,
    };
    try {
      if (editId) await updateShipment(editId, payload);
      else await createShipment(payload);
      setShowForm(false); load();
    } catch (err) { setFormError(errorMessage(err, 'Failed to save shipment.')); } finally { setSaving(false); }
  };

  const handleStatusUpdate = async (id, status) => {
    try { await updateShipment(id, { status }); setShowStatus(null); load(); }
    catch (error) { setPageError(errorMessage(error, 'Failed to update shipment status.')); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await deleteShipment(deleteTarget); setDeleteTarget(null); load(); }
    catch (error) { setPageError(errorMessage(error, 'Failed to delete shipment.')); }
    finally { setDeleting(false); }
  };

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div><h4 className="mb-1">Shipments</h4><p className="text-muted small mb-0">Track and manage all shipments</p></div>
        {canManage && <button className="btn btn-primary btn-sm" onClick={openCreate}><i className="bi bi-plus-lg me-1" />New Shipment</button>}
      </div>

      {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}
      <div className="table-card card">
        <div className="card-header d-flex gap-2 flex-wrap align-items-center justify-content-between">
          <strong className="small">Shipments ({filtered.length})</strong>
          <div className="d-flex gap-2">
            <select className="form-select form-select-sm" style={{ width: 140 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              {Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input className="form-control form-control-sm search-box" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? <div className="empty-state"><i className="bi bi-box-seam d-block" />No shipments found</div> : (
            <table className="table table-hover mb-0">
              <thead><tr><th>Tracking ID</th><th>Customer</th><th>Pickup → Delivery</th><th>Driver</th><th>Status</th><th>Scheduled</th>{canManage && <th>Actions</th>}</tr></thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary small">{s.trackingId}</code></td>
                    <td>{s.customer?.name || '—'}</td>
                    <td><span className="text-muted small">{s.pickupAddress}</span><br /><i className="bi bi-arrow-down small text-muted" /><br /><span className="small">{s.deliveryAddress}</span></td>
                    <td>{s.driver?.name || <span className="text-muted">—</span>}</td>
                    <td>
                      <span className={`badge bg-${statusBadge[s.status]} badge-status`} style={{ cursor: canManage ? 'pointer' : 'default' }} onClick={() => canManage && setShowStatus(s)}>
                        {statusLabel[s.status]}
                      </span>
                    </td>
                    <td>{s.scheduledDate ? new Date(s.scheduledDate).toLocaleDateString() : '—'}</td>
                    {canManage && <td>
                      <button className="btn btn-outline-primary action-btn me-1" onClick={() => openEdit(s)}>Edit</button>
                      <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(s._id)}>Delete</button>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* New Shipment Modal */}
      {showForm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">{editId ? 'Edit Shipment' : 'New Shipment'}</h5><button className="btn-close" onClick={() => setShowForm(false)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
                  <div className="row g-3">
                    <div className="col-12"><label className="form-label small fw-semibold">Customer *</label>
                      <select className="form-select form-select-sm" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} required>
                        <option value="">Select customer</option>
                        {customers.map((c) => <option key={c._id} value={c._id}>{c.name} – {c.email}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Pickup Address *</label><input className="form-control form-control-sm" value={form.pickupAddress} onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Delivery Address *</label><input className="form-control form-control-sm" value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Assign Route</label>
                      <select className="form-select form-select-sm" value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })}>
                        <option value="">— None —</option>
                        {routes.map((r) => <option key={r._id} value={r._id}>{r.name} ({r.source} → {r.destination})</option>)}
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Assign Driver</label>
                      <select className="form-select form-select-sm" value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })}>
                        <option value="">— None —</option>
                        {drivers.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Assign Vehicle</label>
                      <select className="form-select form-select-sm" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}>
                        <option value="">— None —</option>
                        {vehicles.map((v) => <option key={v._id} value={v._id}>{v.registrationNumber} – {v.brand}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Weight (kg)</label><input type="number" className="form-control form-control-sm" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Scheduled Date</label><input type="date" className="form-control form-control-sm" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} /></div>
                    <div className="col-12"><label className="form-label small fw-semibold">Description</label><textarea className="form-control form-control-sm" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : editId ? 'Save Changes' : 'Create Shipment'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      {showStatus && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Update Status</h5><button className="btn-close" onClick={() => setShowStatus(null)} /></div>
              <div className="modal-body">
                <p className="small text-muted mb-3">Shipment: <code>{showStatus.trackingId}</code></p>
                <div className="d-grid gap-2">
                  {Object.entries(statusLabel).map(([k, v]) => (
                    <button key={k} className={`btn btn-sm btn-${statusBadge[k]} ${showStatus.status === k ? 'active' : 'btn-outline-' + statusBadge[k]}`}
                      onClick={() => handleStatusUpdate(showStatus._id, k)}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={!!deleteTarget} title="Delete Shipment" message="Delete this shipment permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
