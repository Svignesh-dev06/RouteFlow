import BrandMark from './BrandMark';

export default function BrandLockup({ size = 34, className = '' }) {
  return (
    <span className={`brand-lockup ${className}`.trim()}>
      <BrandMark size={size} />
      <span className="brand-lockup-copy">
        <span className="brand-lockup-name">Route<span>Flow</span></span>
        <small className="brand-lockup-tagline">FREIGHT &amp; FLEET</small>
      </span>
    </span>
  );
}
