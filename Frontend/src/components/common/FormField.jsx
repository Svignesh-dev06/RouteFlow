export default function FormField({ label, htmlFor, required = false, help, error, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label className="form-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      {children}
      {help && !error && <div className="form-text small">{help}</div>}
      {error && <div className="text-danger small mt-1">{error}</div>}
    </div>
  );
}
