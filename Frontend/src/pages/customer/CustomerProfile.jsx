import { useEffect, useState } from 'react';
import { getMyProfile, updateMyProfile, uploadMyProfileImage } from '../../services/customerPortalService';
import { changePassword } from '../../services/authService';
import { useAuth } from '../../context/useAuth';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

export default function CustomerProfile() {
  const { updateAuthState } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', address: '', profileImage: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [imagePreview, setImagePreview] = useState('');
  const [imageFile, setImageFile] = useState(null);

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
          profileImage: customer?.profileImage || '',
        });
        setImagePreview(customer?.profileImage || '');
      })
      .catch((err) => setMsg({ type: 'danger', text: errorMessage(err, 'Failed to load profile.') }))
      .finally(() => setLoading(false));
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleUploadImage = async () => {
    if (!imageFile) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('profileImage', imageFile);
      const { data } = await uploadMyProfileImage(formData);
      setForm({ ...form, profileImage: data.data.profileImage });
      setImagePreview(data.data.profileImage);
      setMsg({ type: 'success', text: 'Profile image uploaded successfully.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err, 'Failed to upload profile image.') });
    } finally {
      setSaving(false);
    }
  };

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
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="rf-card p-4">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="position-relative">
                {imagePreview ? (
                  <img src={imagePreview} alt="Profile" className="rounded-circle border border-primary" style={{ width: 96, height: 96, objectFit: 'cover' }} />
                ) : (
                  <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center border border-primary" style={{ width: 96, height: 96 }}>
                    <i className="bi bi-person fs-3" />
                  </div>
                )}
                <label className="position-absolute bottom-0 end-0 bg-primary text-white rounded-circle p-2 cursor-pointer" style={{ zIndex: 3 }}>
                            <input type="file" accept="image/jpeg,image/png,image/webp" className="d-none" onChange={handleImageChange} />
                  <i className="bi bi-camera-fill fs-5" />
                </label>
              </div>
              <div>
                <h6 className="fw-bold mb-0">{form.name || 'Customer'}</h6>
                <small className="text-muted">{form.email}</small>
              </div>
              <button type="button" className="btn btn-outline-primary btn-sm ms-auto" onClick={handleUploadImage} disabled={saving || !imageFile}>
                {saving ? 'Uploading...' : 'Upload Photo'}
              </button>
            </div>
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
