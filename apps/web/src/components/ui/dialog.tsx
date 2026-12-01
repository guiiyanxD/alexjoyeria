'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { cn } from '@/lib/utils';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  titleClassName?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
  titleClassName,
}: DialogProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useFocusTrap(open && mounted, dialogRef, onClose);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 print:static print:block print:p-0">
      <div
        className="fixed inset-0 bg-scrim/55 backdrop-blur-[2px] transition-opacity print:hidden"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'relative z-10 w-full max-w-lg rounded-xl border border-border bg-card text-foreground shadow-elevated focus:outline-none print:static print:m-auto print:max-w-[420px] print:border-0 print:border-none print:shadow-none print:rounded-none print:bg-transparent print:p-0',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 print:hidden">
          <div>
            <h2 id={titleId} className={cn('text-lg font-semibold leading-snug', titleClassName)}>
              {title}
            </h2>
            {description ? (
              <div className="mt-1 text-xs text-muted-foreground">{description}</div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold md:h-10 md:w-10 md:min-h-[40px] md:min-w-[40px] print:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div data-dialog-scroll="" className="max-h-[80vh] overflow-y-auto p-5 print:max-h-none print:overflow-visible print:border-none print:p-0">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
