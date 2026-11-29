import { useEffect, useState } from 'react';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../services/customerService';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import ConfirmModal from '../components/common/ConfirmModal';
import { useAuth } from '../context/useAuth';

const EMPTY = { name: '', email: '', phone: '', company: '', address: '' };

export default function Customers() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'manager';
  const [customers, setCustomers] = useState([]);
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
    getCustomers()
      .then(({ data }) => setCustomers(data.data))
      .catch((error) => setPageError(errorMessage(error, 'Failed to load customers.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getCustomers()
      .then(({ data }) => setCustomers(data.data))
      .catch((error) => setPageError(errorMessage(error, 'Failed to load customers.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter((c) =>
    [c.name, c.email, c.phone, c.company].some((v) => v?.toLowerCase().includes(search.toLowerCase()))
  );

  const openCreate = () => { setForm(EMPTY); setEditId(null); setFormError(''); setShowForm(true); };
  const openEdit = (c) => { setForm({ name: c.name, email: c.email, phone: c.phone, company: c.company || '', address: c.address || '' }); setEditId(c._id); setFormError(''); setShowForm(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    try {
      if (editId) await updateCustomer(editId, form);
      else await createCustomer(form);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save customer.'));
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget);
      setDeleteTarget(null);
      load();
    } catch (error) {
      setPageError(errorMessage(error, 'Failed to delete customer.'));
    } finally { setDeleting(false); }
  };

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div><h4 className="mb-1">Customers</h4><p className="text-muted small mb-0">Manage your customer database</p></div>
        {canManage && <button className="btn btn-primary btn-sm" onClick={openCreate}><i className="bi bi-plus-lg me-1" />Add Customer</button>}
      </div>

      {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}
      <div className="table-card card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <strong className="small">All Customers ({filtered.length})</strong>
          <input className="form-control form-control-sm search-box" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-responsive">
          {loading ? <Loader /> : filtered.length === 0 ? (
            <div className="empty-state"><i className="bi bi-people d-block" />No customers found</div>
          ) : (
            <table className="table table-hover mb-0">
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Company</th>{canManage && <th>Actions</th>}</tr></thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c._id}>
                    <td className="fw-semibold">{c.name}</td>
                    <td>{c.email}</td>
                    <td>{c.phone}</td>
                    <td>{c.company || <span className="text-muted">—</span>}</td>
                    {canManage && <td>
                      <button className="btn btn-outline-primary action-btn me-1" onClick={() => openEdit(c)}>Edit</button>
                      <button className="btn btn-outline-danger action-btn" onClick={() => setDeleteTarget(c._id)}>Delete</button>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">{editId ? 'Edit Customer' : 'Add Customer'}</h5><button className="btn-close" onClick={() => setShowForm(false)} /></div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
                  <div className="row g-3">
                    {[['name', 'Full Name', 'text', true], ['email', 'Email', 'email', true], ['phone', 'Phone', 'text', true], ['company', 'Company', 'text', false], ['address', 'Address', 'text', false]].map(([field, label, type, req]) => (
                      <div className="col-12" key={field}>
                        <label className="form-label small fw-semibold">{label}{req && ' *'}</label>
                        <input type={type} className="form-control form-control-sm" value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} required={req} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={!!deleteTarget} title="Delete Customer" message="Are you sure you want to delete this customer? This action cannot be undone." onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </>
  );
}
