import { useEffect, useState } from 'react';
import { getDriverProfile, updateDriverProfile } from '../../services/driverPortalService';
import { changePassword } from '../../services/authService';
import { useAuth } from '../../context/useAuth';
import PageHeader from '../../components/common/PageHeader';
import LoadingState from '../../components/common/LoadingState';
import errorMessage from '../../services/errorMessage';

export default function DriverProfile() {
  const { updateAuthState } = useAuth();
  const [driver, setDriver] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '', availability: 'available' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    getDriverProfile()
      .then(({ data }) => {
        const d = data.data;
        setDriver(d);
        setForm({
          name: d.name || '',
          phone: d.phone || '',
          address: d.address || '',
          availability: d.availability || 'available',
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
      const { data } = await updateDriverProfile(form);
      setDriver((prev) => ({ ...prev, ...data.data }));
      updateAuthState({ driver: data.data });
      setMsg({ type: 'success', text: 'Driver profile updated.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err, 'Failed to save profile.') });
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return setPwMsg({ type: 'danger', text: 'New passwords do not match.' });
    }
    try {
      await changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwMsg({ type: 'success', text: 'Password updated successfully.' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'danger', text: errorMessage(err, 'Failed to change password.') });
    }
  };

  if (loading) return <LoadingState text="Loading driver profile..." />;

  return (
    <>
      <PageHeader
        eyebrow="Driver Account"
        title="Driver Profile & Availability"
        subtitle={driver?.provider ? `Fleet Carrier: ${driver.provider.companyName}` : 'Update your contact details and duty status.'}
      />

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Driver Details</h6>
            {msg.text && <div className={`alert alert-${msg.type} small py-2`}>{msg.text}</div>}
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone *</label>
                  <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">License Number</label>
                  <input className="form-control" value={driver?.licenseNumber || ''} disabled />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Duty Availability</label>
                  <select className="form-select" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                    <option value="available">Available</option>
                    <option value="on_trip">On Trip</option>
                    <option value="off_duty">Off Duty</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Address</label>
                  <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="col-12">
                  <button type="submit" className="btn btn-primary btn-sm px-4" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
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
                <label className="form-label">Current Password</label>
                <input type="password" className="form-control" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label">New Password</label>
                <input type="password" className="form-control" minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Confirm Password</label>
                <input type="password" className="form-control" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-outline-primary btn-sm">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
