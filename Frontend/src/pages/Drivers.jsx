import { useEffect, useState } from 'react';
import { getDrivers, createDriver, updateDriver, deleteDriver } from '../services/driverService';
import errorMessage from '../services/errorMessage';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import ConfirmModal from '../components/common/ConfirmModal';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/useAuth';

const EMPTY = { name: '', email: '', phone: '', licenseNumber: '', licenseExpiry: '', experience: 0, availability: 'available', address: '', portalPassword: '' };

export default function Drivers() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';
  const canManage = isAdmin || user?.role === 'provider';
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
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
    getDrivers()
      .then(({ data }) => setDrivers(data.data || []))
      .catch((error) => setPageError(errorMessage(error, 'Failed to load drivers.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getDrivers()
      .then(({ data }) => setDrivers(data.data || []))
      .catch((error) => setPageError(errorMessage(error, 'Failed to load drivers.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = drivers.filter((d) => {
    const matchText = [d.name, d.email, d.licenseNumber, d.phone, d.provider?.companyName]
      .some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !availabilityFilter || d.availability === availabilityFilter;
    return matchText && matchStatus;
  });

  const openCreate = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (d) => {
    setForm({
      name: d.name,
      email: d.email,
      phone: d.phone,
      licenseNumber: d.licenseNumber,
      licenseExpiry: d.licenseExpiry?.substring(0, 10) || '',
      experience: d.experience,
      availability: d.availability,
      address: d.address || '',
      portalPassword: '',
    });
    setEditId(d._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = { ...form };
    if (!payload.portalPassword) delete payload.portalPassword;
    try {
      if (editId) await updateDriver(editId, payload);
      else await createDriver(payload);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save driver.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteDriver(deleteTarget);
      setDeleteTarget(null);
      load();
    } catch (error) {
      setPageError(errorMessage(error, 'Failed to delete driver.'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Driver',
      render: (d) => (
        <div>
          <div className="fw-semibold">{d.name}</div>
          <div className="text-muted small">{d.email}</div>
        </div>
      ),
    },
    ...(isAdmin ? [{ key: 'provider', label: 'Provider', render: (d) => <span className="small">{d.provider?.companyName || 'Platform'}</span> }] : []),
    { key: 'licenseNumber', label: 'License No.', render: (d) => <span className="small">{d.licenseNumber}</span> },
    { key: 'phone', label: 'Phone', render: (d) => <span className="small">{d.phone}</span> },
    { key: 'experience', label: 'Experience', render: (d) => <span className="small">{d.experience} yrs</span> },
    { key: 'portal', label: 'Portal Access', render: (d) => <span className={`badge ${d.user ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>{d.user ? 'Enabled' : 'Fleet Only'}</span> },
    { key: 'availability', label: 'Status', render: (d) => <StatusBadge status={d.availability} /> },
    ...(canManage
      ? [{
          key: 'actions',
          label: 'Actions',
          render: (d) => (
            <div className="d-flex gap-1">
              <button type="button" className="btn btn-outline-primary action-btn" onClick={() => openEdit(d)}>Edit</button>
              <button type="button" className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(d._id)}>Delete</button>
            </div>
          ),
        }]
      : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Fleet Personnel"
        title={isAdmin ? 'Platform Drivers' : 'Driver Management'}
        subtitle={isAdmin ? 'Monitor and manage drivers across all carriers' : 'Manage drivers and optionally enable their Driver Mobile Portal login'}
        actions={
          canManage && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1" />Add Driver
            </button>
          )
        }
      />

      <DataTable
        title="Drivers"
        columns={columns}
        rows={filtered}
        loading={loading}
        error={pageError}
        onRetry={load}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search driver name, license, or phone..."
        filters={
          <select className="form-select form-select-sm" style={{ width: 150 }} value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="on_trip">On Trip</option>
            <option value="off_duty">Off Duty</option>
          </select>
        }
        emptyIcon="bi-person-badge"
        emptyTitle="No drivers found"
        emptyMessage="Add drivers to dispatch shipments and enable mobile trip updates."
      />

      <Modal show={showForm} title={editId ? 'Edit Driver' : 'Add Driver'} size="lg" onClose={() => setShowForm(false)}>
        <form onSubmit={handleSave}>
          {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label">Full Name *</label><input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Email *</label><input type="email" className="form-control form-control-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Phone *</label><input className="form-control form-control-sm" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">License Number *</label><input className="form-control form-control-sm" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">License Expiry *</label><input type="date" className="form-control form-control-sm" value={form.licenseExpiry} onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label">Experience (years)</label><input type="number" min="0" className="form-control form-control-sm" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
            <div className="col-md-6">
              <label className="form-label">Availability</label>
              <select className="form-select form-select-sm" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                <option value="available">Available</option><option value="on_trip">On Trip</option><option value="off_duty">Off Duty</option>
              </select>
            </div>
            <div className="col-md-6"><label className="form-label">Address</label><input className="form-control form-control-sm" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="col-12">
              <label className="form-label">Driver Portal Password {editId ? '(leave blank to keep existing)' : '(optional — enables Driver Portal login)'}</label>
              <input type="password" minLength={6} className="form-control form-control-sm" placeholder="Min 6 characters to create/update Driver login" value={form.portalPassword} onChange={(e) => setForm({ ...form, portalPassword: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save Driver'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal show={!!deleteTarget} title="Delete Driver" message="Delete this driver permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
