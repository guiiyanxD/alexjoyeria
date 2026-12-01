'use client';

import { cn } from '@/lib/utils';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  if (compact) {
    return (
      <div
        role="img"
        aria-label="ALEX JOYERÍA"
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-xl border border-brand-gold/40 bg-accent-surface text-brand-gold',
          className,
        )}
      >
        <svg
          viewBox="0 0 40 40"
          className="h-6 w-6"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16 4c.4 7.2 2 8.8 9.2 9.2-7.2.4-8.8 2-9.2 9.2-.4-7.2-2-8.8-9.2-9.2C14 12.8 15.6 11.2 16 4Z" />
          <rect x="15.5" y="13" width="1" height="22" opacity="0.65" />
          <path d="M28 19c.2 3.2 1 4 4.2 4.2-3.2.2-4 1-4.2 4.2-.2-3.2-1-4-4.2-4.2 3.2-.2 4-1 4.2-4.2Z" />
          <rect x="27.6" y="23" width="0.8" height="11" opacity="0.55" />
        </svg>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-gold/45 bg-accent-surface text-brand-gold">
        <svg
          viewBox="0 0 40 40"
          className="h-5 w-5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16 4c.4 7.2 2 8.8 9.2 9.2-7.2.4-8.8 2-9.2 9.2-.4-7.2-2-8.8-9.2-9.2C14 12.8 15.6 11.2 16 4Z" />
          <rect x="15.5" y="13" width="1" height="22" opacity="0.65" />
          <path d="M28 19c.2 3.2 1 4 4.2 4.2-3.2.2-4 1-4.2 4.2-.2-3.2-1-4-4.2-4.2 3.2-.2 4-1 4.2-4.2Z" />
          <rect x="27.6" y="23" width="0.8" height="11" opacity="0.55" />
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
