import { useEffect, useState } from 'react';
import { getRoutes, createRoute, updateRoute, deleteRoute } from '../services/routeService';
import { getDrivers } from '../services/driverService';
import { getVehicles } from '../services/vehicleService';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import ConfirmModal from '../components/common/ConfirmModal';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/useAuth';

const EMPTY = { name: '', source: '', destination: '', distanceKm: '', estimatedDurationHrs: '', assignedDriver: '', assignedVehicle: '', status: 'active', notes: '' };

const fetchRouteData = () =>
  Promise.all([getRoutes(), getDrivers(), getVehicles()]).then(([routes, drivers, vehicles]) => ({
    routes: routes.data.data || [],
    drivers: drivers.data.data || [],
    vehicles: vehicles.data.data || [],
  }));

export default function RoutesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';
  const canManage = isAdmin || user?.role === 'provider';
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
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
    fetchRouteData()
      .then(({ routes: nextRoutes, drivers: nextDrivers, vehicles: nextVehicles }) => {
        setRoutes(nextRoutes);
        setDrivers(nextDrivers);
        setVehicles(nextVehicles);
      })
      .catch((error) => setPageError(errorMessage(error, 'Failed to load routes and assignment options.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRouteData()
      .then(({ routes: nextRoutes, drivers: nextDrivers, vehicles: nextVehicles }) => {
        setRoutes(nextRoutes);
        setDrivers(nextDrivers);
        setVehicles(nextVehicles);
      })
      .catch((error) => setPageError(errorMessage(error, 'Failed to load routes and assignment options.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = routes.filter((r) =>
    [r.name, r.source, r.destination, r.provider?.companyName].some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

  const openCreate = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (r) => {
    setForm({
      name: r.name,
      source: r.source,
      destination: r.destination,
      distanceKm: r.distanceKm,
      estimatedDurationHrs: r.estimatedDurationHrs,
      assignedDriver: r.assignedDriver?._id || '',
      assignedVehicle: r.assignedVehicle?._id || '',
      status: r.status,
      notes: r.notes || '',
    });
    setEditId(r._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = { ...form, assignedDriver: form.assignedDriver || null, assignedVehicle: form.assignedVehicle || null };
    try {
      if (editId) await updateRoute(editId, payload);
      else await createRoute(payload);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save route.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteRoute(deleteTarget);
      setDeleteTarget(null);
      load();
    } catch (error) {
      setPageError(errorMessage(error, 'Failed to delete route.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">{isAdmin ? 'Platform Routes' : 'My Logistics Routes'}</h4>
          <p className="text-muted small mb-0">{isAdmin ? 'Monitor transit corridors across all carriers' : 'Manage service corridors and default fleet assignments'}</p>
        </div>
        {canManage && <button className="btn btn-primary btn-sm" onClick={openCreate}><i className="bi bi-plus-lg me-1" />Add Route</button>}
      </div>

      {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}
      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">All Routes ({filtered.length})</strong>
          <input className="form-control form-control-sm search-box" placeholder="Search routes..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? <div className="empty-state"><i className="bi bi-signpost-split d-block" />No routes found</div> : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  {isAdmin && <th>Provider</th>}
                  <th>Source → Destination</th>
                  <th>Distance</th>
                  <th>Est. Duration</th>
                  <th>Driver</th>
                  <th>Vehicle</th>
                  <th>Status</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r._id}>
                    <td className="fw-semibold">{r.name}</td>
                    {isAdmin && <td className="small">{r.provider?.companyName || <span className="text-muted">Platform</span>}</td>}
                    <td className="small">{r.source} <i className="bi bi-arrow-right text-muted" /> {r.destination}</td>
                    <td className="small">{r.distanceKm} km</td>
                    <td className="small">{r.estimatedDurationHrs} hrs</td>
                    <td className="small">{r.assignedDriver?.name || <span className="text-muted">Unassigned</span>}</td>
                    <td className="small">{r.assignedVehicle?.registrationNumber || <span className="text-muted">Unassigned</span>}</td>
                    <td><StatusBadge status={r.status} /></td>
                    {canManage && (
                      <td>
                        <button className="btn btn-outline-primary action-btn me-1" onClick={() => openEdit(r)}>Edit</button>
                        <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(r._id)}>Delete</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showForm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">{editId ? 'Edit Route' : 'Add Route'}</h5><button className="btn-close" onClick={() => setShowForm(false)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
                  <div className="row g-3">
                    <div className="col-12"><label className="form-label small fw-semibold">Route Name *</label><input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Source *</label><input className="form-control form-control-sm" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Destination *</label><input className="form-control form-control-sm" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Distance (km) *</label><input type="number" step="0.1" className="form-control form-control-sm" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Est. Duration (hrs) *</label><input type="number" step="0.1" className="form-control form-control-sm" value={form.estimatedDurationHrs} onChange={(e) => setForm({ ...form, estimatedDurationHrs: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Assign Driver</label>
                      <select className="form-select form-select-sm" value={form.assignedDriver} onChange={(e) => setForm({ ...form, assignedDriver: e.target.value })}>
                        <option value="">— Unassigned —</option>
                        {drivers.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.availability})</option>)}
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Assign Vehicle</label>
                      <select className="form-select form-select-sm" value={form.assignedVehicle} onChange={(e) => setForm({ ...form, assignedVehicle: e.target.value })}>
                        <option value="">— Unassigned —</option>
                        {vehicles.map((v) => <option key={v._id} value={v._id}>{v.registrationNumber} – {v.brand} {v.model}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Status</label>
                      <select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                        <option value="active">Active</option><option value="inactive">Inactive</option><option value="completed">Completed</option>
                      </select>
                    </div>
                    <div className="col-12"><label className="form-label small fw-semibold">Notes</label><textarea className="form-control form-control-sm" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={!!deleteTarget} title="Delete Route" message="Delete this route permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
