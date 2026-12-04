export default function BrandMark({ size = 32, className = '' }) {
  return (
    <svg
      className={`brand-mark-svg ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="6" fill="currentColor" />
      <path
        d="M8 22V10h8.5c3.04 0 5.5 2.24 5.5 5s-2.46 5-5.5 5H12"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m16.5 20 6 4" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="10" r="2.5" fill="#F28C28" />
    </svg>
  );
}
