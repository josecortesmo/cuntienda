import { useId, type ReactElement } from 'react';
import { branding } from '../../config/branding';

/* ---------- BrandMark · Cristian ---------- */
export function BrandMark({ compact = false }: { compact?: boolean }): ReactElement {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const brandId = `ct-brand-${uid}`;
  const brandBgId = `ct-brand-bg-${uid}`;
  const brandBagId = `ct-brand-bag-${uid}`;

  return (
    <span className="logo">
      <svg className="logo-mark" viewBox="0 0 48 48" role="img" aria-label={branding.appName} focusable="false">
        <defs>
          <linearGradient id={brandId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff3c4" />
            <stop offset="45%" stopColor="#f5c95a" />
            <stop offset="100%" stopColor="#b8862b" />
          </linearGradient>
          <linearGradient id={brandBgId} x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stopColor="#2a1f0c" />
            <stop offset="55%" stopColor="#100b05" />
            <stop offset="100%" stopColor="#050302" />
          </linearGradient>
          <linearGradient id={brandBagId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5c95a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#b8862b" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="14" fill={`url(#${brandBgId})`} stroke={`url(#${brandId})`} strokeWidth="1.7" />
        <rect x="4.6" y="4.6" width="38.8" height="38.8" rx="11.5" fill="none" stroke="#ffe9a8" strokeOpacity="0.16" strokeWidth="0.9" />
        <path
          d="M13.5 18h21l2 16.4a3.2 3.2 0 0 1-3.18 3.6H14.68a3.2 3.2 0 0 1-3.18-3.6L13.5 18Z"
          fill={`url(#${brandBagId})`}
          stroke={`url(#${brandId})`}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M18.4 18v-2.6a5.6 5.6 0 0 1 11.2 0V18"
          fill="none"
          stroke={`url(#${brandId})`}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M24 22.6l1.9 4.1 4.1 1.9-4.1 1.9-1.9 4.1-1.9-4.1-4.1-1.9 4.1-1.9 1.9-4.1Z"
          fill={`url(#${brandId})`}
        />
      </svg>
      {!compact && (
        <span
          className={
            branding.optionalBrand.enabled
              ? 'logo-type logo-type--co-branded'
              : 'logo-type'
          }
        >
          {branding.wordmark}
          <span className="logo-dot">.</span>
          {branding.optionalBrand.enabled && (
            <span className="logo-optional-brand">
              {branding.optionalBrand.name}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
