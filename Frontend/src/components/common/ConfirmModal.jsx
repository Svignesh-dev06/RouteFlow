export default function ConfirmModal({ show, title, message, onConfirm, onCancel, loading }) {
  if (!show) return null;
  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header border-0">
            <h5 className="modal-title">{title || 'Confirm'}</h5>
            <button className="btn-close" onClick={onCancel} />
          </div>
          <div className="modal-body">
            <p className="text-muted mb-0">{message}</p>
          </div>
          <div className="modal-footer border-0">
            <button className="btn btn-secondary btn-sm" onClick={onCancel} disabled={loading}>Cancel</button>
            <button className="btn btn-danger btn-sm" onClick={onConfirm} disabled={loading}>
              {loading ? <span className="spinner-border spinner-border-sm" /> : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
