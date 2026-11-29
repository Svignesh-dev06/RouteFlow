import { useEffect, useState } from 'react';
import { createMyAddress, deleteMyAddress, getMyAddresses, updateMyAddress } from '../../services/customerPortalService';
import Loader from '../../components/common/Loader';
import ConfirmModal from '../../components/common/ConfirmModal';
import errorMessage from '../../services/errorMessage';

const EMPTY = { label: '', contactName: '', phone: '', addressLine: '', city: '', state: '', postalCode: '', country: 'India', isDefault: false };

export default function CustomerAddresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    getMyAddresses()
      .then(({ data }) => setAddresses(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load saved addresses.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getMyAddresses()
      .then(({ data }) => setAddresses(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load saved addresses.')))
      .finally(() => setLoading(false));
  }, []);

  const openNew = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (a) => {
    setForm({
      label: a.label,
      contactName: a.contactName,
      phone: a.phone,
      addressLine: a.addressLine,
      city: a.city,
      state: a.state || '',
      postalCode: a.postalCode || '',
      country: a.country || 'India',
      isDefault: !!a.isDefault,
    });
    setEditId(a._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editId) await updateMyAddress(editId, form);
      else await createMyAddress(form);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save address.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteMyAddress(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete address.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">Saved Addresses</h4>
          <p className="text-muted small mb-0">Save frequent pickup and delivery locations for faster booking.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openNew}>
          <i className="bi bi-plus-lg me-1" />Add Address
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <Loader />
      ) : addresses.length === 0 ? (
        <div className="rf-card empty-state">
          <i className="bi bi-geo-alt d-block" />
          <p className="mb-2">No saved addresses yet.</p>
          <button className="btn btn-primary btn-sm" onClick={openNew}>Add Your First Address</button>
        </div>
      ) : (
        <div className="row g-3">
          {addresses.map((a) => (
            <div className="col-md-6 col-lg-4" key={a._id}>
              <div className={`rf-card p-3 h-100 d-flex flex-column justify-content-between ${a.isDefault ? 'border-primary' : ''}`}>
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold">{a.label}</span>
                    {a.isDefault && <span className="badge bg-primary-subtle text-primary">Default</span>}
                  </div>
                  <div className="small fw-semibold text-dark">{a.contactName}</div>
                  <div className="small text-muted mb-2">{a.phone}</div>
                  <div className="small text-secondary">
                    {a.addressLine}, {a.city}{a.state ? `, ${a.state}` : ''} {a.postalCode}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-top d-flex gap-2">
                  <button className="btn btn-outline-primary action-btn" onClick={() => openEdit(a)}>Edit</button>
                  <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteId(a._id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editId ? 'Edit Address' : 'Add Saved Address'}</h5>
                <button className="btn-close" onClick={() => setShowForm(false)} />
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small">{formError}</div>}
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Label (e.g. Main Warehouse, Office) *</label>
                      <input className="form-control form-control-sm" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Contact Name *</label>
                      <input className="form-control form-control-sm" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Phone *</label>
                      <input className="form-control form-control-sm" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Street Address *</label>
                      <input className="form-control form-control-sm" value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">City *</label>
                      <input className="form-control form-control-sm" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">State</label>
                      <input className="form-control form-control-sm" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Postal Code</label>
                      <input className="form-control form-control-sm" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" id="defAddr" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
                        <label className="form-check-label small" htmlFor="defAddr">Set as default address</label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save Address'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={!!deleteId} title="Delete Address" message="Remove this saved address?" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} loading={deleting} />
    </>
  );
}
