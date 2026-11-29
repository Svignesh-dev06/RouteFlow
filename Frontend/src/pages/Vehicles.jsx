import { useEffect, useState } from 'react';
import { getVehicles, createVehicle, updateVehicle, deleteVehicle } from '../services/vehicleService';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import ConfirmModal from '../components/common/ConfirmModal';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/useAuth';

const EMPTY = { registrationNumber: '', type: 'truck', brand: '', model: '', year: new Date().getFullYear(), capacityKg: '', status: 'active', fuelType: 'diesel', lastMaintenanceDate: '' };

function FormField({ label, children, col = 'col-md-6' }) {
  return (
    <div className={col}><label className="form-label small fw-semibold">{label}</label>{children}</div>
  );
}

export default function Vehicles() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';
  const canManage = isAdmin || user?.role === 'provider';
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
    getVehicles()
      .then(({ data }) => setVehicles(data.data || []))
      .catch((error) => setPageError(errorMessage(error, 'Failed to load vehicles.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getVehicles()
      .then(({ data }) => setVehicles(data.data || []))
      .catch((error) => setPageError(errorMessage(error, 'Failed to load vehicles.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = vehicles.filter((v) =>
    [v.registrationNumber, v.brand, v.model, v.type, v.provider?.companyName].some((x) => x?.toLowerCase().includes(search.toLowerCase()))
  );

  const openCreate = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (v) => {
    setForm({
      registrationNumber: v.registrationNumber,
      type: v.type,
      brand: v.brand,
      model: v.model,
      year: v.year,
      capacityKg: v.capacityKg,
      status: v.status,
      fuelType: v.fuelType,
      lastMaintenanceDate: v.lastMaintenanceDate?.substring(0, 10) || '',
    });
    setEditId(v._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editId) await updateVehicle(editId, form);
      else await createVehicle(form);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save vehicle.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteVehicle(deleteTarget);
      setDeleteTarget(null);
      load();
    } catch (error) {
      setPageError(errorMessage(error, 'Failed to delete vehicle.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">{isAdmin ? 'Platform Vehicles' : 'My Fleet Vehicles'}</h4>
          <p className="text-muted small mb-0">{isAdmin ? 'Monitor vehicles across all logistics providers' : 'Add, edit, and maintain your delivery vehicles'}</p>
        </div>
        {canManage && <button className="btn btn-primary btn-sm" onClick={openCreate}><i className="bi bi-plus-lg me-1" />Add Vehicle</button>}
      </div>

      {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}
      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">Fleet ({filtered.length})</strong>
          <input className="form-control form-control-sm search-box" placeholder="Search vehicles..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? <div className="empty-state"><i className="bi bi-truck d-block" />No vehicles found</div> : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Reg. No.</th>
                  {isAdmin && <th>Provider</th>}
                  <th>Type</th>
                  <th>Brand / Model</th>
                  <th>Year</th>
                  <th>Capacity</th>
                  <th>Fuel</th>
                  <th>Status</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v._id}>
                    <td className="fw-semibold">{v.registrationNumber}</td>
                    {isAdmin && <td className="small">{v.provider?.companyName || <span className="text-muted">Platform</span>}</td>}
                    <td className="text-capitalize small">{v.type}</td>
                    <td className="small">{v.brand} {v.model}</td>
                    <td className="small">{v.year}</td>
                    <td className="small">{v.capacityKg} kg</td>
                    <td className="text-capitalize small">{v.fuelType}</td>
                    <td><StatusBadge status={v.status} /></td>
                    {canManage && (
                      <td>
                        <button className="btn btn-outline-primary action-btn me-1" onClick={() => openEdit(v)}>Edit</button>
                        <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(v._id)}>Delete</button>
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
              <div className="modal-header"><h5 className="modal-title">{editId ? 'Edit Vehicle' : 'Add Vehicle'}</h5><button className="btn-close" onClick={() => setShowForm(false)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
                  <div className="row g-3">
                    <FormField label="Registration Number *"><input className="form-control form-control-sm" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} required /></FormField>
                    <FormField label="Type *"><select className="form-select form-select-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="truck">Truck</option><option value="van">Van</option><option value="bike">Bike</option><option value="car">Car</option><option value="trailer">Trailer</option></select></FormField>
                    <FormField label="Brand *"><input className="form-control form-control-sm" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} required /></FormField>
                    <FormField label="Model *"><input className="form-control form-control-sm" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} required /></FormField>
                    <FormField label="Year *"><input type="number" className="form-control form-control-sm" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} required /></FormField>
                    <FormField label="Capacity (kg) *"><input type="number" className="form-control form-control-sm" value={form.capacityKg} onChange={(e) => setForm({ ...form, capacityKg: e.target.value })} required /></FormField>
                    <FormField label="Fuel Type"><select className="form-select form-select-sm" value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })}><option value="diesel">Diesel</option><option value="petrol">Petrol</option><option value="electric">Electric</option><option value="cng">CNG</option></select></FormField>
                    <FormField label="Status"><select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="in_maintenance">In Maintenance</option><option value="retired">Retired</option></select></FormField>
                    <FormField label="Last Maintenance Date" col="col-12"><input type="date" className="form-control form-control-sm" value={form.lastMaintenanceDate} onChange={(e) => setForm({ ...form, lastMaintenanceDate: e.target.value })} /></FormField>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={!!deleteTarget} title="Delete Vehicle" message="Delete this vehicle permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
