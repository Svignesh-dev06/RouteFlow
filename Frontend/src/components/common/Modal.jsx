export default function Modal({ show, title, onClose, size = '', footer, children }) {
  if (!show) return null;
  return (
    <div className="modal show d-block" style={{ background: 'rgba(15, 23, 42, 0.55)' }} role="dialog" aria-modal="true">
      <div className={`modal-dialog modal-dialog-centered ${size ? `modal-${size}` : ''}`}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title fw-bold fs-6">{title}</h5>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close modal" />
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-footer">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
