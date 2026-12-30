import type { CoreAppId } from '../system/applications';
import { applications } from '../system/applications';
import { APP_PNG_ICONS, APP_TILE_GRADIENTS } from './thanas-assets';

interface ThanasAppIconProps {
  appId: CoreAppId;
  size?: number;
  radius?: number;
  className?: string;
}

/**
 * Renders the matching macOS-style PNG icon extracted from ThanasOS when available,
 * or a ThanasOS-style frosted gradient glass tile with the app's Lucide icon.
 */
export function ThanasAppIcon({ appId, size = 48, radius, className = '' }: ThanasAppIconProps) {
  const app = applications[appId];
  const pngSrc = APP_PNG_ICONS[appId];
  const tile = APP_TILE_GRADIENTS[appId];
  const borderRadius = radius ?? Math.max(10, Math.round(size * 0.225));
  const Icon = app.icon;

  if (pngSrc) {
    return (
      <span
        className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${className}`}
        style={{ width: size, height: size, borderRadius }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pngSrc}
          alt=""
          className="w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 relative ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius,
        background: tile.bg,
        color: tile.color,
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.22)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.04) 48%, rgba(0,0,0,0.12) 100%)',
          pointerEvents: 'none',
        }}
      />
      <Icon size={Math.round(size * 0.52)} strokeWidth={1.85} style={{ position: 'relative', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.25))' }} aria-hidden="true" />
    </span>
  );
}
