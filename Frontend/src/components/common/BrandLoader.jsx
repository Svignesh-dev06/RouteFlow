import BrandMark from './BrandMark';

export default function BrandLoader({ size = 96, className = '', text = '' }) {
  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center brand-loader-wrap ${className}`.trim()}
      style={{ width: '100%', height: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
    >
      <div className="brand-loader" style={{ width: size, height: size }}>
        <svg
          className="brand-mark-svg brand-loader-svg"
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <rect width="32" height="32" rx="6" fill="#142D4E" className="brand-loader-bg" />
          <path
            d="M8 22V10h8.5c3.04 0 5.5 2.24 5.5 5s-2.46 5-5.5 5H12"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="brand-loader-path"
          />
          <path d="m16.5 20 6 4" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round" className="brand-loader-arrow" />
          <circle cx="24" cy="10" r="2.5" fill="#F28C28" className="brand-loader-dot" />
        </svg>
      </div>
      {text && <span className="brand-loader-text">{text}</span>}
    </div>
  );
}
