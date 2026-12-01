'use client';

import { useId } from 'react';

interface HeroSparklesProps {
  className?: string;
}

export function HeroSparkles({ className = '' }: HeroSparklesProps) {
  const gradId = useId();
  const gradUrl = `url(#${gradId})`;

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 48 48"
        className="h-6 w-6 drop-shadow-[0_0_12px_var(--halo)] animate-[pulse_3.6s_ease-in-out_infinite] motion-reduce:animate-none"
        fill="none"
      >
        <path
          d="M24 0 C24 13.25 34.75 24 48 24 C34.75 24 24 34.75 24 48 C24 34.75 13.25 24 0 24 C13.25 24 24 13.25 24 0 Z"
          fill={gradUrl}
        />
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'var(--gold-stop-1)' }} />
            <stop offset="26%" style={{ stopColor: 'var(--gold-stop-2)' }} />
            <stop offset="52%" style={{ stopColor: 'var(--gold-stop-3)' }} />
            <stop offset="74%" style={{ stopColor: 'var(--gold-stop-4)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--gold-stop-5)' }} />
          </linearGradient>
        </defs>
      </svg>
      {/* Estrella secundaria pequeña 1 */}
      <svg
        viewBox="0 0 24 24"
        className="absolute -top-1 -right-1.5 h-3 w-3 animate-[ping_4.2s_cubic-bezier(0,0,0.2,1)_infinite] motion-reduce:animate-none opacity-80"
        fill="none"
      >
        <path
          d="M12 0 C12 6.6 17.4 12 24 12 C17.4 12 12 17.4 12 24 C12 17.4 6.6 12 0 12 C6.6 12 12 6.6 12 0 Z"
          fill={gradUrl}
        />
      </svg>
      {/* Estrella secundaria pequeña 2 */}
      <svg
        viewBox="0 0 24 24"
        className="absolute -bottom-0.5 -left-1.5 h-2.5 w-2.5 animate-[pulse_2.8s_ease-in-out_infinite] motion-reduce:animate-none opacity-70"
        fill="none"
      >
        <path
          d="M12 0 C12 6.6 17.4 12 24 12 C17.4 12 12 17.4 12 24 C12 17.4 6.6 12 0 12 C6.6 12 12 6.6 12 0 Z"
          fill={gradUrl}
        />
      </svg>
    </div>
  );
}
