import { useEffect, useState } from 'react';
import { getAdminCustomers, toggleCustomerStatus } from '../../services/adminService';
import { createCustomer, updateCustomer, deleteCustomer } from '../../services/customerService';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import ConfirmModal from '../../components/common/ConfirmModal';
import errorMessage from '../../services/errorMessage';

const EMPTY = { name: '', email: '', phone: '', company: '', address: '' };

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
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
    getAdminCustomers()
      .then(({ data }) => setCustomers(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load customers.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getAdminCustomers()
      .then(({ data }) => setCustomers(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Failed to load customers.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter((c) =>
    [c.name, c.email, c.phone, c.company].some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

  const openCreate = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (c) => {
    setForm({ name: c.name, email: c.email, phone: c.phone, company: c.company || '', address: c.address || '' });
    setEditId(c._id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editId) await updateCustomer(editId, form);
      else await createCustomer(form);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save customer.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleCustomerStatus(id);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to update customer status.'));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteCustomer(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete customer.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">Customer Management</h4>
          <p className="text-muted small mb-0">Manage registered shippers, shipment counts, and account status.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}><i className="bi bi-plus-lg me-1" />Add Customer</button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">All Customers ({filtered.length})</strong>
          <input className="form-control form-control-sm search-box" placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? (
            <div className="empty-state"><i className="bi bi-people d-block" />No customers found</div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Phone</th>
                  <th>Company</th>
                  <th>Shipments</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div className="fw-semibold">{c.name}</div>
                      <div className="text-muted small">{c.email}</div>
                    </td>
                    <td className="small">{c.phone}</td>
                    <td className="small">{c.company || <span className="text-muted">—</span>}</td>
                    <td><span className="badge bg-primary-subtle text-primary">{c.shipmentsCount ?? 0}</span></td>
                    <td><StatusBadge status={c.status || 'active'} /></td>
                    <td>
                      <div className="d-flex gap-1">
                        <button className="btn btn-outline-primary action-btn" onClick={() => openEdit(c)}>Edit</button>
                        <button className="btn btn-outline-secondary action-btn" onClick={() => handleToggle(c._id)}>
                          {c.status === 'inactive' ? 'Activate' : 'Deactivate'}
                        </button>
                        <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteId(c._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showForm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">{editId ? 'Edit Customer' : 'Add Customer'}</h5><button className="btn-close" onClick={() => setShowForm(false)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small">{formError}</div>}
                  <div className="row g-3">
                    {[['name', 'Full Name', 'text', true], ['email', 'Email', 'email', true], ['phone', 'Phone', 'text', true], ['company', 'Company', 'text', false], ['address', 'Address', 'text', false]].map(([field, label, type, req]) => (
                      <div className="col-12" key={field}>
                        <label className="form-label small fw-semibold">{label}{req && ' *'}</label>
                        <input type={type} className="form-control form-control-sm" value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} required={req} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={!!deleteId} title="Delete Customer" message="Delete this customer record permanently?" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} loading={deleting} />
    </>
  );
}
