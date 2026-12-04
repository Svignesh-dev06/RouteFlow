import { useState } from 'react';

export default function ImageWithFallback({
  src,
  fallbackSrc = '/images/hero/highway-freight.webp',
  alt,
  className = '',
  aspectClass = '',
  loading = 'lazy',
  ...rest
}) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);
  const [failed, setFailed] = useState(false);

  const handleError = () => {
    if (imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  if (failed) {
    return (
      <div
        className={`d-flex flex-column align-items-center justify-content-center text-muted border rounded ${aspectClass} ${className}`}
        style={{ background: 'var(--color-surface-subtle)', minHeight: 160 }}
        role="img"
        aria-label={alt}
      >
        <i className="bi bi-truck fs-2 mb-1" aria-hidden="true" />
        <span className="small">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden ${aspectClass}`}>
      <img
        src={imgSrc}
        alt={alt}
        loading={loading}
        onError={handleError}
        className={`rf-img-cover ${className}`}
        {...rest}
      />
    </div>
  );
}
