import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface AlertProps {
  tone?: 'error' | 'success' | 'info' | 'warning';
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Alert({
  tone = 'error',
  title,
  children,
  className,
}: AlertProps) {
  const toneStyles = {
    error: 'border-destructive/40 bg-destructive-surface text-destructive',
    success: 'border-success/40 bg-success-surface text-success',
    warning: 'border-warning/40 bg-warning-surface text-warning',
    info: 'border-brand-gold/50 bg-accent-surface text-accent-foreground',
  }[tone];

  const Icon =
    tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm',
        toneStyles,
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-xs leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
}
