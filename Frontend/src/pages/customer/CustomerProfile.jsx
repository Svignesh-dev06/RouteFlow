import { useEffect, useState } from 'react';
import { getMyProfile, updateMyProfile } from '../../services/customerPortalService';
import { changePassword } from '../../services/authService';
import { useAuth } from '../../context/useAuth';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function CustomerProfile() {
  const { updateAuthState } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', address: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    getMyProfile()
      .then(({ data }) => {
        const { user, customer } = data.data;
        setForm({
          name: customer?.name || user?.name || '',
          email: customer?.email || user?.email || '',
          phone: customer?.phone || user?.phone || '',
          company: customer?.company || user?.company || '',
          address: customer?.address || '',
        });
      })
      .catch((err) => setMsg({ type: 'danger', text: errorMessage(err, 'Failed to load profile.') }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const { data } = await updateMyProfile(form);
      updateAuthState({ user: data.data.user, customer: data.data.customer });
      setMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err, 'Failed to update profile.') });
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return setPwMsg({ type: 'danger', text: 'New passwords do not match.' });
    }
    setPwSaving(true);
    setPwMsg({ type: '', text: '' });
    try {
      await changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwMsg({ type: 'success', text: 'Password changed successfully.' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'danger', text: errorMessage(err, 'Failed to update password.') });
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Customer Profile</h4>
        <p className="text-muted small mb-0">Manage your contact information and account security.</p>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Account Information</h6>
            {msg.text && <div className={`alert alert-${msg.type} small py-2`}>{msg.text}</div>}
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Email</label>
                  <input className="form-control form-control-sm bg-light" value={form.email} disabled />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Phone *</label>
                  <input className="form-control form-control-sm" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Company</label>
                  <input className="form-control form-control-sm" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Default Billing / Primary Address</label>
                  <textarea className="form-control form-control-sm" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="col-12">
                  <button type="submit" className="btn btn-primary btn-sm px-4" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                </div>
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Change Password</h6>
            {pwMsg.text && <div className={`alert alert-${pwMsg.type} small py-2`}>{pwMsg.text}</div>}
            <form onSubmit={handlePassword}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Current Password</label>
                <input type="password" className="form-control form-control-sm" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">New Password</label>
                <input type="password" className="form-control form-control-sm" minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Confirm New Password</label>
                <input type="password" className="form-control form-control-sm" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-outline-primary btn-sm" disabled={pwSaving}>{pwSaving ? 'Updating...' : 'Update Password'}</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
