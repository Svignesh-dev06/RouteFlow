import { useEffect, useState } from 'react';
import { getProviderProfile, updateProviderProfile } from '../../services/providerPortalService';
import { changePassword } from '../../services/authService';
import { useAuth } from '../../context/useAuth';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function ProviderSettings() {
  const { updateAuthState } = useAuth();
  const [acceptingShipments, setAcceptingShipments] = useState(true);
  const [operatingHours, setOperatingHours] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    getProviderProfile()
      .then(({ data }) => {
        setAcceptingShipments(data.data.acceptingShipments !== false);
        setOperatingHours(data.data.operatingHours || 'Mon - Sat, 08:00 - 20:00');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveOps = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const { data } = await updateProviderProfile({ acceptingShipments, operatingHours });
      updateAuthState({ provider: data.data });
      setMsg({ type: 'success', text: 'Operational settings updated.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err, 'Failed to save settings.') });
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return setPwMsg({ type: 'danger', text: 'Passwords do not match.' });
    }
    try {
      await changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwMsg({ type: 'success', text: 'Password updated successfully.' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'danger', text: errorMessage(err, 'Failed to change password.') });
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Provider Settings</h4>
        <p className="text-muted small mb-0">Configure dispatch availability, operating hours, and security.</p>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Operational Preferences</h6>
            {msg.text && <div className={`alert alert-${msg.type} small py-2`}>{msg.text}</div>}
            <form onSubmit={handleSaveOps}>
              <div className="form-check form-switch mb-3">
                <input className="form-check-input" type="checkbox" id="acceptSwitch" checked={acceptingShipments} onChange={(e) => setAcceptingShipments(e.target.checked)} />
                <label className="form-check-label small fw-semibold" htmlFor="acceptSwitch">
                  Accepting New Customer Shipment Bookings
                </label>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Operating Hours</label>
                <input className="form-control form-control-sm" value={operatingHours} onChange={(e) => setOperatingHours(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Account Password</h6>
            {pwMsg.text && <div className={`alert alert-${pwMsg.type} small py-2`}>{pwMsg.text}</div>}
            <form onSubmit={handlePassword}>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Current Password</label>
                <input type="password" className="form-control form-control-sm" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold">New Password</label>
                <input type="password" className="form-control form-control-sm" minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Confirm Password</label>
                <input type="password" className="form-control form-control-sm" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-outline-primary btn-sm">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
