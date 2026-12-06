export default function FormField({ label, htmlFor, required = false, error, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label className="form-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      {children}
      {error && <div className="text-danger small mt-1">{error}</div>}
    </div>
  );
}
