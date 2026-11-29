import { useEffect, useState } from 'react';
import { getDrivers, createDriver, updateDriver, deleteDriver } from '../services/driverService';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import ConfirmModal from '../components/common/ConfirmModal';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/useAuth';

const EMPTY = { name: '', email: '', phone: '', licenseNumber: '', licenseExpiry: '', experience: 0, availability: 'available', address: '' };

export default function Drivers() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';
  const canManage = isAdmin || user?.role === 'provider';
  const [drivers, setDrivers] = useState([]);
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

  const filtered = drivers.filter((d) =>
    [d.name, d.email, d.licenseNumber, d.phone, d.provider?.companyName].some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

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
    });
    setEditId(d._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editId) await updateDriver(editId, form);
      else await createDriver(form);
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

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">{isAdmin ? 'Platform Drivers' : 'My Drivers'}</h4>
          <p className="text-muted small mb-0">{isAdmin ? 'Monitor and manage drivers across all carriers' : 'Manage your fleet driver pool'}</p>
        </div>
        {canManage && <button className="btn btn-primary btn-sm" onClick={openCreate}><i className="bi bi-plus-lg me-1" />Add Driver</button>}
      </div>

      {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}
      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">All Drivers ({filtered.length})</strong>
          <input className="form-control form-control-sm search-box" placeholder="Search drivers..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? (
            <div className="empty-state"><i className="bi bi-person-badge d-block" />No drivers found</div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  {isAdmin && <th>Provider</th>}
                  <th>License No.</th>
                  <th>Phone</th>
                  <th>Experience</th>
                  <th>Status</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d._id}>
                    <td><div className="fw-semibold">{d.name}</div><div className="text-muted small">{d.email}</div></td>
                    {isAdmin && <td className="small">{d.provider?.companyName || <span className="text-muted">Platform</span>}</td>}
                    <td className="small">{d.licenseNumber}</td>
                    <td className="small">{d.phone}</td>
                    <td className="small">{d.experience} yrs</td>
                    <td><StatusBadge status={d.availability} /></td>
                    {canManage && (
                      <td>
                        <button className="btn btn-outline-primary action-btn me-1" onClick={() => openEdit(d)}>Edit</button>
                        <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(d._id)}>Delete</button>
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
              <div className="modal-header"><h5 className="modal-title">{editId ? 'Edit Driver' : 'Add Driver'}</h5><button className="btn-close" onClick={() => setShowForm(false)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
                  <div className="row g-3">
                    <div className="col-md-6"><label className="form-label small fw-semibold">Full Name *</label><input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Email *</label><input type="email" className="form-control form-control-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Phone *</label><input className="form-control form-control-sm" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">License Number *</label><input className="form-control form-control-sm" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">License Expiry *</label><input type="date" className="form-control form-control-sm" value={form.licenseExpiry} onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })} required /></div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Experience (years)</label><input type="number" min="0" className="form-control form-control-sm" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Availability</label>
                      <select className="form-select form-select-sm" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                        <option value="available">Available</option><option value="on_trip">On Trip</option><option value="off_duty">Off Duty</option>
                      </select>
                    </div>
                    <div className="col-md-6"><label className="form-label small fw-semibold">Address</label><input className="form-control form-control-sm" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={!!deleteTarget} title="Delete Driver" message="Delete this driver permanently?" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
