import { useEffect, useState } from 'react';
import { getProviderProfile, updateProviderProfile, uploadProviderProfileImage } from '../../services/providerPortalService';
import { useAuth } from '../../context/useAuth';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

const SERVICE_LIST = ['standard', 'express', 'freight', 'cold_chain'];

export default function ProviderProfile() {
  const { updateAuthState } = useAuth();
  const [provider, setProvider] = useState(null);
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    licenseNumber: '',
    taxId: '',
    baseRatePerKg: 45,
    fleetCapacity: 5,
    serviceAreasText: '',
    serviceTypes: ['standard', 'express'],
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [imagePreview, setImagePreview] = useState('');
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    getProviderProfile()
      .then(({ data }) => {
        const p = data.data;
        setProvider(p);
        setForm({
          companyName: p.companyName || '',
          contactName: p.contactName || '',
          phone: p.phone || '',
          address: p.address || '',
          city: p.city || '',
          state: p.state || '',
          licenseNumber: p.licenseNumber || '',
          taxId: p.taxId || '',
          baseRatePerKg: p.baseRatePerKg || 45,
          fleetCapacity: p.fleetCapacity || 5,
          serviceAreasText: (p.serviceAreas || []).join(', '),
          serviceTypes: p.serviceTypes || ['standard'],
          description: p.description || '',
        });
        setImagePreview(p.profileImage || '');
      })
      .catch((err) => setMsg({ type: 'danger', text: errorMessage(err, 'Failed to load profile.') }))
      .finally(() => setLoading(false));
  }, []);

  const toggleServiceType = (st) => {
    setForm((prev) => ({
      ...prev,
      serviceTypes: prev.serviceTypes.includes(st)
        ? prev.serviceTypes.filter((x) => x !== st)
        : [...prev.serviceTypes, st],
    }));
  };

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
    setMsg({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('profileImage', imageFile);
      const { data } = await uploadProviderProfileImage(formData);
      setImagePreview(data.data.profileImage);
      setImageFile(null);
      const updatedProvider = { ...provider, profileImage: data.data.profileImage };
      setProvider(updatedProvider);
      updateAuthState({ provider: updatedProvider });
      setMsg({ type: 'success', text: 'Company profile image uploaded successfully.' });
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
      const { data } = await updateProviderProfile({
        ...form,
        baseRatePerKg: Number(form.baseRatePerKg),
        fleetCapacity: Number(form.fleetCapacity),
        serviceAreas: form.serviceAreasText.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setProvider(data.data);
      updateAuthState({ provider: data.data });
      setMsg({ type: 'success', text: 'Company profile updated successfully.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err, 'Failed to update profile.') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-1">Provider Company Profile</h4>
        </div>
        {provider && <StatusBadge status={provider.status} />}
      </div>

      {msg.text && <div className={`alert alert-${msg.type} small`}>{msg.text}</div>}

      <form onSubmit={handleSave} className="rf-card p-4">
        <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
          <div className="position-relative">
            {imagePreview ? (
              <img src={imagePreview} alt="Company profile" className="rounded-circle border" style={{ width: 88, height: 88, objectFit: 'cover' }} />
            ) : (
              <div className="rounded-circle bg-light text-secondary border d-flex align-items-center justify-content-center" style={{ width: 88, height: 88 }}>
                <i className="bi bi-building fs-3" aria-hidden="true" />
              </div>
            )}
            <label className="position-absolute bottom-0 end-0 bg-primary text-white rounded-circle p-2" style={{ cursor: 'pointer' }}>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="d-none" onChange={handleImageChange} disabled={saving} aria-label="Choose company profile image" />
              <i className="bi bi-camera-fill" aria-hidden="true" />
            </label>
          </div>
          <div>
            <h6 className="fw-bold mb-1">{form.companyName || 'Company profile'}</h6>
            <small className="text-muted">Add a logo or company profile photo</small>
          </div>
          <button type="button" className="btn btn-outline-primary btn-sm ms-auto" onClick={handleUploadImage} disabled={saving || !imageFile}>
            {saving ? 'Uploading...' : 'Upload Image'}
          </button>
        </div>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Company Name *</label>
            <input className="form-control form-control-sm" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Primary Contact Name *</label>
            <input className="form-control form-control-sm" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} required />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Business Phone *</label>
            <input className="form-control form-control-sm" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">City</label>
            <input className="form-control form-control-sm" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">State</label>
            <input className="form-control form-control-sm" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold">Headquarters / Hub Address</label>
            <input className="form-control form-control-sm" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Transport License No.</label>
            <input className="form-control form-control-sm" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Tax / GST ID</label>
            <input className="form-control form-control-sm" value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Base Rate (₹ / kg)</label>
            <input type="number" step="0.5" min="1" className="form-control form-control-sm" value={form.baseRatePerKg} onChange={(e) => setForm({ ...form, baseRatePerKg: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Fleet Capacity</label>
            <input type="number" min="1" className="form-control form-control-sm" value={form.fleetCapacity} onChange={(e) => setForm({ ...form, fleetCapacity: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Service Areas (comma-separated)</label>
            <input className="form-control form-control-sm" placeholder="Bengaluru, Mumbai, Pune" value={form.serviceAreasText} onChange={(e) => setForm({ ...form, serviceAreasText: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold d-block">Supported Service Types</label>
            <div className="d-flex flex-wrap gap-2">
              {SERVICE_LIST.map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => toggleServiceType(st)}
                  className={`btn btn-sm text-capitalize ${form.serviceTypes.includes(st) ? 'btn-primary' : 'btn-outline-secondary'}`}
                >
                  {st.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold">Company Description</label>
            <textarea className="form-control form-control-sm" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-primary btn-sm px-4" disabled={saving}>
              {saving ? 'Saving...' : 'Save Company Profile'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
