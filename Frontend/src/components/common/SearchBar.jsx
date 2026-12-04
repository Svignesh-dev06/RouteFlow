export default function SearchBar({ value, onChange, placeholder = 'Search...', ariaLabel = 'Search' }) {
  return (
    <div className="input-group input-group-sm search-box">
      <span className="input-group-text">
        <i className="bi bi-search text-muted" aria-hidden="true" />
      </span>
      <input
        type="search"
        className="form-control"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
