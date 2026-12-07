import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { buildSrcSet } from '../../utils/images';

/**
 * Image with explicit sizing hints and a graceful fallback, so a blocked or missing
 * photo shows a neutral tile instead of a broken-image icon.
 */
export default function SmartImage({
  src,
  alt,
  className = '',
  sizes,
  priority = false,
  width,
  height,
}) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-surface text-ink/40 ${className}`}
      >
        <ImageOff size={28} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      srcSet={buildSrcSet(src)}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
