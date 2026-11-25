'use client';

import { Gem } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn, getMediaUrl } from '@/lib/utils';

interface JewelImageProps {
  imagePath: string | null | undefined;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  iconClassName?: string;
  fallbackLabel?: string;
  compactBadgeFrame?: boolean;
}

export function JewelImage({
  imagePath,
  alt,
  className,
  fallbackClassName,
  iconClassName = 'h-6 w-6',
  fallbackLabel,
  compactBadgeFrame = false,
}: JewelImageProps) {
  const src = getMediaUrl(imagePath);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground',
          fallbackClassName,
        )}
      >
        {compactBadgeFrame ? (
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-gold/30 bg-accent-surface text-brand-gold">
            <Gem className={iconClassName} aria-hidden="true" />
          </div>
        ) : (
          <Gem className={cn('text-brand-gold', iconClassName)} aria-hidden="true" />
        )}
        {fallbackLabel ? <span className="text-xs">{fallbackLabel}</span> : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
