import { useEffect, useState } from 'react';
import { getVehicles, createVehicle, updateVehicle, deleteVehicle } from '../services/vehicleService';
import errorMessage from '../services/errorMessage';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import ConfirmModal from '../components/common/ConfirmModal';
import StatusBadge from '../components/common/StatusBadge';
import ImageWithFallback from '../components/common/ImageWithFallback';
import { useAuth } from '../context/useAuth';

const EMPTY = { registrationNumber: '', type: 'truck', brand: '', model: '', year: new Date().getFullYear(), capacityKg: '', status: 'active', fuelType: 'diesel', lastMaintenanceDate: '' };

const TYPE_THUMB = {
  truck: '/images/trucks/heavy-freight-truck.webp',
  trailer: '/images/trucks/flatbed-cargo-truck.webp',
  van: '/images/vehicles/delivery-van.webp',
  car: '/images/vehicles/delivery-van.webp',
  bike: '/images/drivers/delivery-driver.webp',
};

function FormField({ label, children, col = 'col-md-6' }) {
  return (
    <div className={col}><label className="form-label">{label}</label>{children}</div>
  );
}

export default function Vehicles() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';
  const canManage = isAdmin || user?.role === 'provider';
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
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

  const filtered = vehicles.filter((v) => {
    const matchText = [v.registrationNumber, v.brand, v.model, v.type, v.provider?.companyName]
      .some((x) => x?.toLowerCase().includes(search.toLowerCase()));
    const matchType = !typeFilter || v.type === typeFilter;
    return matchText && matchType;
  });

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

  const columns = [
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (v) => (
        <div className="d-flex align-items-center gap-2">
          <div style={{ width: 52, height: 36, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
            <ImageWithFallback src={TYPE_THUMB[v.type] || TYPE_THUMB.truck} alt={`${v.brand} ${v.model}`} />
          </div>
          <div>
            <div className="fw-semibold">{v.registrationNumber}</div>
            <div className="text-muted small">{v.brand} {v.model} ({v.year})</div>
          </div>
        </div>
      ),
    },
    ...(isAdmin ? [{ key: 'provider', label: 'Provider', render: (v) => <span className="small">{v.provider?.companyName || 'Platform'}</span> }] : []),
    { key: 'type', label: 'Category', render: (v) => <span className="text-capitalize small">{v.type}</span> },
    { key: 'capacityKg', label: 'Capacity', render: (v) => <span className="small">{v.capacityKg} kg</span> },
    { key: 'fuelType', label: 'Fuel', render: (v) => <span className="text-capitalize small">{v.fuelType}</span> },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v.status} /> },
    ...(canManage
      ? [{
          key: 'actions',
          label: 'Actions',
          render: (v) => (
            <div className="d-flex gap-1">
              <button type="button" className="btn btn-outline-primary action-btn" onClick={() => openEdit(v)}>Edit</button>
              <button type="button" className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(v._id)}>Delete</button>
            </div>
          ),
        }]
      : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Fleet Inventory"
        title={isAdmin ? 'Platform Vehicles' : 'Vehicle Management'}
        subtitle={isAdmin ? 'Monitor vehicles across all logistics providers' : 'Add, edit, and maintain your delivery fleet'}
        actions={
          canManage && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1" />Add Vehicle
            </button>
          )
        }
      />

      <DataTable
        title="Fleet"
        columns={columns}
        rows={filtered}
        loading={loading}
        error={pageError}
        onRetry={load}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search reg. no., brand, or model..."
        filters={
          <select className="form-select form-select-sm" style={{ width: 150 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            <option value="truck">Truck</option>
            <option value="trailer">Trailer</option>
            <option value="van">Van</option>
            <option value="car">Car</option>
            <option value="bike">Bike</option>
          </select>
        }
        emptyIcon="bi-truck"
        emptyTitle="No vehicles found"
        emptyMessage="Add commercial trucks, trailers, or delivery vans to your fleet."
      />

      <Modal show={showForm} title={editId ? 'Edit Vehicle' : 'Add Vehicle'} size="lg" onClose={() => setShowForm(false)}>
        <form onSubmit={handleSave}>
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
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save Vehicle'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal show={!!deleteTarget} title="Delete Vehicle" message="Delete this vehicle permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
