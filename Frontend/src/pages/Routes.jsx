import { useEffect, useState } from 'react';
import { getRoutes, createRoute, updateRoute, deleteRoute } from '../services/routeService';
import { getDrivers } from '../services/driverService';
import { getVehicles } from '../services/vehicleService';
import errorMessage from '../services/errorMessage';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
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
  const [statusFilter, setStatusFilter] = useState('');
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

  const filtered = routes.filter((r) => {
    const matchText = [r.name, r.source, r.destination, r.provider?.companyName]
      .some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchText && matchStatus;
  });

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

  const columns = [
    { key: 'name', label: 'Route Name', render: (r) => <span className="fw-semibold">{r.name}</span> },
    ...(isAdmin ? [{ key: 'provider', label: 'Provider', render: (r) => <span className="small">{r.provider?.companyName || 'Platform'}</span> }] : []),
    { key: 'corridor', label: 'Corridor', render: (r) => <span className="small">{r.source} → {r.destination}</span> },
    { key: 'distance', label: 'Distance / ETA', render: (r) => <span className="small">{r.distanceKm} km &bull; {r.estimatedDurationHrs} hrs</span> },
    { key: 'driver', label: 'Driver', render: (r) => <span className="small">{r.assignedDriver?.name || 'Unassigned'}</span> },
    { key: 'vehicle', label: 'Vehicle', render: (r) => <span className="small">{r.assignedVehicle?.registrationNumber || 'Unassigned'}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ...(canManage
      ? [{
          key: 'actions',
          label: 'Actions',
          render: (r) => (
            <div className="d-flex gap-1">
              <button type="button" className="btn btn-outline-primary action-btn" onClick={() => openEdit(r)}>Edit</button>
              <button type="button" className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(r._id)}>Delete</button>
            </div>
          ),
        }]
      : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Transit Corridors"
        title={isAdmin ? 'Platform Routes' : 'Route Management'}
        subtitle={isAdmin ? 'Monitor transit corridors across all carriers' : 'Define freight corridors and default driver/vehicle assignments'}
        actions={
          canManage && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1" />Add Route
            </button>
          )
        }
      />

      <DataTable
        title="Routes"
        columns={columns}
        rows={filtered}
        loading={loading}
        error={pageError}
        onRetry={load}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search route, source, or destination..."
        filters={
          <select className="form-select form-select-sm" style={{ width: 145 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="completed">Completed</option>
          </select>
        }
        emptyIcon="bi-signpost-split"
        emptyTitle="No routes found"
        emptyMessage="Add freight corridors to streamline driver and vehicle dispatch."
      />

      <Modal show={showForm} title={editId ? 'Edit Route' : 'Add Route'} size="lg" onClose={() => setShowForm(false)}>
        <form onSubmit={handleSave}>
          {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
          <div className="row g-3">
            <div className="col-12"><label className="form-label">Route Name *</label><input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Source *</label><input className="form-control form-control-sm" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Destination *</label><input className="form-control form-control-sm" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Distance (km) *</label><input type="number" step="0.1" className="form-control form-control-sm" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Est. Duration (hrs) *</label><input type="number" step="0.1" className="form-control form-control-sm" value={form.estimatedDurationHrs} onChange={(e) => setForm({ ...form, estimatedDurationHrs: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Assign Driver</label>
              <select className="form-select form-select-sm" value={form.assignedDriver} onChange={(e) => setForm({ ...form, assignedDriver: e.target.value })}>
                <option value="">— Unassigned —</option>
                {drivers.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.availability})</option>)}
              </select>
            </div>
            <div className="col-md-6"><label className="form-label">Assign Vehicle</label>
              <select className="form-select form-select-sm" value={form.assignedVehicle} onChange={(e) => setForm({ ...form, assignedVehicle: e.target.value })}>
                <option value="">— Unassigned —</option>
                {vehicles.map((v) => <option key={v._id} value={v._id}>{v.registrationNumber} – {v.brand} {v.model}</option>)}
              </select>
            </div>
            <div className="col-md-6"><label className="form-label">Status</label>
              <select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option><option value="inactive">Inactive</option><option value="completed">Completed</option>
              </select>
            </div>
            <div className="col-12"><label className="form-label">Notes</label><textarea className="form-control form-control-sm" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save Route'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal show={!!deleteTarget} title="Delete Route" message="Delete this route permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
