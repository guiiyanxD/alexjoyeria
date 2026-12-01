'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

interface BrandEmblemHeroProps {
  className?: string;
}

function BrandEmblemShapes() {
  return (
    <>
      <path d="M16 4c.4 7.2 2 8.8 9.2 9.2-7.2.4-8.8 2-9.2 9.2-.4-7.2-2-8.8-9.2-9.2C14 12.8 15.6 11.2 16 4Z" />
      <rect x="15.5" y="13" width="1" height="22" opacity="0.65" />
      <path d="M28 19c.2 3.2 1 4 4.2 4.2-3.2.2-4 1-4.2 4.2-.2-3.2-1-4-4.2-4.2 3.2-.2 4-1 4.2-4.2Z" />
      <rect x="27.6" y="23" width="0.8" height="11" opacity="0.55" />
    </>
  );
}

/**
 * Emblema SVG monumental libre (sin cuadro contenedor) con degradado oro
 * champán multi-stop y destello blanco diagonal acorde a `.btn-gold-shine`.
 */
export function BrandEmblemHero({ className }: BrandEmblemHeroProps) {
  const uid = useId();
  const goldGradId = `brand-hero-gold-${uid}`;
  const shineGradId = `brand-hero-shine-${uid}`;
  const clipId = `brand-hero-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 40 40"
      className={cn(
        'brand-svg-shine shrink-0 drop-shadow-[0_8px_24px_var(--halo)]',
        className,
      )}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'var(--gold-stop-1)' }} />
          <stop offset="26%" style={{ stopColor: 'var(--gold-stop-2)' }} />
          <stop offset="52%" style={{ stopColor: 'var(--gold-stop-3)' }} />
          <stop offset="74%" style={{ stopColor: 'var(--gold-stop-4)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--gold-stop-5)' }} />
        </linearGradient>
        <linearGradient id={shineGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style={{ stopColor: 'rgb(255 255 255)' }} stopOpacity="0" />
          <stop offset="50%" style={{ stopColor: 'rgb(255 255 255)' }} stopOpacity="0.85" />
          <stop offset="100%" style={{ stopColor: 'rgb(255 255 255)' }} stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <BrandEmblemShapes />
        </clipPath>
      </defs>

      <g
        fill={`url(#${goldGradId})`}
        stroke="var(--primary)"
        strokeOpacity="0.32"
        strokeWidth="0.35"
      >
        <BrandEmblemShapes />
      </g>

      <g clipPath={`url(#${clipId})`} className="pointer-events-none">
        <rect
          x="0"
          y="-10"
          width="22"
          height="60"
          fill={`url(#${shineGradId})`}
          className="brand-svg-shine-beam"
        />
      </g>
    </svg>
  );
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  if (compact) {
    return (
      <div
        role="img"
        aria-label="ALEX JOYERÍA"
        className={cn(
          'btn-gold-shine flex h-10 w-10 items-center justify-center rounded-xl border border-brand-gold/45 shadow-subtle',
          className,
        )}
      >
        <svg
          viewBox="0 0 40 40"
          className="h-6 w-6"
          fill="currentColor"
          aria-hidden="true"
        >
          <BrandEmblemShapes />
        </svg>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div className="btn-gold-shine flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-gold/45 shadow-subtle">
        <svg
          viewBox="0 0 40 40"
          className="h-5 w-5"
          fill="currentColor"
          aria-hidden="true"
        >
          <BrandEmblemShapes />
        </svg>
      </div>
      <div className="leading-none">
        <p className="font-display text-lg font-medium tracking-[0.14em] text-primary">
          ALEX
        </p>
        <p className="mt-0.5 text-[11px] font-semibold tracking-[0.22em] text-muted-foreground">
          JOYERÍA
        </p>
      </div>
    </div>
  );
}
