import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { uploadDeliveryProof, getDeliveryProof } from '../services/deliveryProofService';
import Loader from '../components/common/Loader';
import StatusBadge from '../components/common/StatusBadge';
import errorMessage from '../services/errorMessage';

export default function DeliveryProof() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [proof, setProof] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProof = async () => {
    try {
      const res = await getDeliveryProof(id);
      setProof(res.data.data);
    } catch (err) {
      // 404 means no proof yet, that's fine
      if (err.response?.status !== 404) {
        setError(errorMessage(err, 'Failed to load delivery proof.'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProof();
  }, [id]);

  const handleUpload = async (e) => {
    e.preventDefault();
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('deliveryProof', file);

    setUploading(true);
    setError('');
    setSuccess('');
    try {
      await uploadDeliveryProof(id, formData);
      setSuccess('Delivery proof uploaded successfully!');
      setUploading(false);
      e.target.value = '';
      setTimeout(loadProof, 500);
    } catch (err) {
      setError(errorMessage(err, 'Failed to upload delivery proof.'));
      setUploading(false);
    }
  };

  if (loading) return <Loader text="Loading delivery proof..." />;

  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">Delivery Proof</h4>
          <p className="text-muted small mb-0">Upload signed delivery receipt or proof-of-delivery document.</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/provider/shipments')}>
          <i className="bi bi-arrow-left me-1" />Back to Shipments
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-4">
        {/* Upload Card */}
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header bg-light fw-semibold">
              Upload Delivery Proof
            </div>
            <div className="card-body">
              <p className="text-muted small mb-3">
                Accepted formats: JPEG, PNG, PDF (max 10MB). Once uploaded, the shipment will be marked as <strong>Delivered</strong> and the customer will be notified.
              </p>
              <form onSubmit={handleUpload}>
                <div className="mb-4">
                  <label className="form-label small fw-semibold d-block mb-2">Select File <span className="text-danger">*</span></label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    className="form-control form-control-sm"
                    onChange={handleUpload}
                    disabled={uploading}
                  />
                  <div className="form-text text-muted small">Choose a delivery receipt or POD document</div>
                </div>
                <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/provider/shipments')}>
                  Cancel
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Existing Proof Card */}
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header bg-light fw-semibold">
              Current Proof
            </div>
            <div className="card-body">
              {!proof ? (
                <div className="empty-state text-center py-4">
                  <i className="bi bi-file-earmark-text text-muted d-block mb-3" style={{ fontSize: '2.5rem' }} />
                  <p className="text-muted small mb-0">No delivery proof uploaded yet.</p>
                </div>
              ) : (
                <>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Original File</label>
                    <div className="fw-semibold d-block">{proof.originalName}</div>
                    <div className="text-muted small">{Math.round(proof.fileSize / 1024)} KB</div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Uploaded At</label>
                    <div className="fw-semibold d-block">{new Date(proof.uploadedAt).toLocaleString()}</div>
                  </div>
                  <div className="d-grid">
                    <a
                      href={`/api/delivery-proof/${id}/delivery-proof`}
                      className="btn btn-outline-primary"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="bi bi-download me-1" />Download Proof
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}