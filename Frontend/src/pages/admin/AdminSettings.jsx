import { useEffect, useState } from 'react';
import { getPlatformSettings, updatePlatformSettings } from '../../services/adminService';
import { changePassword } from '../../services/authService';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function AdminSettings() {
  const [form, setForm] = useState({
    platformName: 'RouteFlow Logistics',
    supportEmail: '',
    supportPhone: '',
    currency: 'INR',
    standardRatePerKg: 45,
    expressMultiplier: 1.5,
    freightMultiplier: 1.25,
    coldChainMultiplier: 1.8,
    requireProviderApproval: true,
    maintenanceMode: false,
    announcementBanner: '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    getPlatformSettings()
      .then(({ data }) => {
        if (data.data) setForm((prev) => ({ ...prev, ...data.data }));
      })
      .catch((err) => setMsg({ type: 'danger', text: errorMessage(err, 'Failed to load settings.') }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await updatePlatformSettings({
        ...form,
        standardRatePerKg: Number(form.standardRatePerKg),
        expressMultiplier: Number(form.expressMultiplier),
        freightMultiplier: Number(form.freightMultiplier),
        coldChainMultiplier: Number(form.coldChainMultiplier),
      });
      setMsg({ type: 'success', text: 'Platform settings saved successfully.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err, 'Failed to update settings.') });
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
      setPwMsg({ type: 'success', text: 'Admin password updated.' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'danger', text: errorMessage(err, 'Failed to change password.') });
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">Platform Settings</h4>
        <p className="text-muted small mb-0">Configure global pricing rules, provider onboarding policy, and announcements.</p>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Global Configuration</h6>
            {msg.text && <div className={`alert alert-${msg.type} small py-2`}>{msg.text}</div>}
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Platform Name</label>
                  <input className="form-control form-control-sm" value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Support Email</label>
                  <input className="form-control form-control-sm" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Support Phone</label>
                  <input className="form-control form-control-sm" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Default Standard Rate (₹/kg)</label>
                  <input type="number" step="0.5" min="1" className="form-control form-control-sm" value={form.standardRatePerKg} onChange={(e) => setForm({ ...form, standardRatePerKg: e.target.value })} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Express Multiplier</label>
                  <input type="number" step="0.05" min="1" className="form-control form-control-sm" value={form.expressMultiplier} onChange={(e) => setForm({ ...form, expressMultiplier: e.target.value })} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Freight Multiplier</label>
                  <input type="number" step="0.05" min="1" className="form-control form-control-sm" value={form.freightMultiplier} onChange={(e) => setForm({ ...form, freightMultiplier: e.target.value })} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Cold Chain Multiplier</label>
                  <input type="number" step="0.05" min="1" className="form-control form-control-sm" value={form.coldChainMultiplier} onChange={(e) => setForm({ ...form, coldChainMultiplier: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Public Site Announcement Banner (Optional)</label>
                  <input className="form-control form-control-sm" placeholder="e.g. Same-day dispatch now live across Bengaluru & Mumbai" value={form.announcementBanner} onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })} />
                </div>
                <div className="col-12">
                  <div className="form-check form-switch mb-2">
                    <input className="form-check-input" type="checkbox" id="reqApproval" checked={form.requireProviderApproval} onChange={(e) => setForm({ ...form, requireProviderApproval: e.target.checked })} />
                    <label className="form-check-label small fw-semibold" htmlFor="reqApproval">
                      Require Admin Approval Before New Providers Access Operations
                    </label>
                  </div>
                </div>
                <div className="col-12">
                  <button type="submit" className="btn btn-primary btn-sm px-4" disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
                </div>
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-3">Admin Security</h6>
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
              <button type="submit" className="btn btn-outline-primary btn-sm">Update Admin Password</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
