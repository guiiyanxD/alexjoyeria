'use client';

import {
  formatExchangeRateValue,
  type ParallelExchangeRateDto,
} from '@alex-joyeria/shared-schemas';
import { RefreshCw, TrendingUp } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useParallelExchangeRate } from '@/lib/exchange-rate-context';
import { cn } from '@/lib/utils';

type ParallelRateWidgetMode = 'expanded' | 'rail' | 'mobile-header';

function formatFetchedTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getStatusBadge(
  data: ParallelExchangeRateDto | null,
  error: string | null,
) {
  if (error && !data?.available) {
    return { label: 'Sin conexión', tone: 'destructive' as const };
  }
  if (!data) {
    return { label: 'Cargando', tone: 'neutral' as const };
  }
  if (!data.configured) {
    return { label: 'Sin token', tone: 'neutral' as const };
  }
  if (!data.available) {
    return { label: 'No disponible', tone: 'warning' as const };
  }
  if (data.stale) {
    return { label: 'Respaldo', tone: 'warning' as const };
  }
  return { label: 'Paralelo', tone: 'gold' as const };
}

interface DetailBodyProps {
  data: ParallelExchangeRateDto | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
}

function ParallelRateDetailBody({
  data,
  loading,
  refreshing,
  error,
  onRefresh,
}: DetailBodyProps) {
  const statusBadge = getStatusBadge(data, error);
  const parallel = data?.available ? data.parallel : null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <TrendingUp
            className="h-3.5 w-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="truncate text-xs font-semibold text-foreground">
            TC Paralelo (Bs)
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Badge tone={statusBadge.tone} className="px-2 py-0 text-xs">
            {statusBadge.label}
          </Badge>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading || refreshing}
            aria-busy={refreshing}
            aria-label="Actualizar tipo de cambio paralelo"
            title="Actualizar tipo de cambio"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface-subtle text-muted-foreground transition-colors hover:border-brand-gold/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 md:h-8 md:w-8"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5',
                refreshing && 'animate-spin motion-reduce:animate-none',
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-3 gap-1.5">
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      ) : parallel ? (
        <>
          <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
            <div className="rounded-lg border border-border bg-surface-subtle/70 px-1.5 py-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Compra
              </p>
              <p className="text-xs font-semibold text-foreground">
                {formatExchangeRateValue(parallel.buy)}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface-subtle/70 px-1.5 py-1.5">
              <p className="text-xs font-medium text-muted-foreground">Venta</p>
              <p className="text-xs font-semibold text-foreground">
                {formatExchangeRateValue(parallel.sell)}
              </p>
            </div>

            <div className="rounded-lg border border-brand-gold/40 bg-accent-surface px-1.5 py-1.5">
              <p className="text-xs font-medium text-accent-foreground">
                Prom.
              </p>
              <p className="text-xs font-bold text-accent-foreground">
                {formatExchangeRateValue(parallel.average)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
            <span>
              {data?.stale
                ? 'Último valor guardado'
                : data?.date
                  ? `Fecha ${data.date}`
                  : 'Wavesoft'}
            </span>
            <span>Act. {formatFetchedTime(parallel.fetchedAt)}</span>
          </div>

          {error ? (
            <p role="status" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}
        </>
      ) : (
        <div className="rounded-lg border border-border bg-surface-subtle/70 px-2.5 py-2 text-xs text-muted-foreground">
          {data?.reason === 'NOT_CONFIGURED'
            ? 'Configura WAVESOFT_API_TOKEN en la API para consultar el dólar paralelo.'
            : (error ?? 'No fue posible obtener la cotización paralela.')}
        </div>
      )}
    </div>
  );
}

interface PopoverShellProps {
  wrapperClassName: string;
  panelClassName: string;
  detailProps: DetailBodyProps;
  renderTrigger: (args: {
    triggerRef: RefObject<HTMLButtonElement>;
    popoverOpen: boolean;
    popoverId: string;
    toggle: () => void;
  }) => ReactNode;
}

function ParallelRatePopoverShell({
  wrapperClassName,
  panelClassName,
  detailProps,
  renderTrigger,
}: PopoverShellProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!popoverOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPopoverOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPopoverOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [popoverOpen]);

  return (
    <div ref={containerRef} className={cn('relative', wrapperClassName)}>
      {renderTrigger({
        triggerRef,
        popoverOpen,
        popoverId,
        toggle: () => setPopoverOpen((prev) => !prev),
      })}
      {popoverOpen ? (
        <div
          id={popoverId}
          role="dialog"
          aria-label="Detalle de tipo de cambio paralelo"
          className={cn(
            'absolute z-40 rounded-xl border border-border bg-card shadow-elevated',
            panelClassName,
          )}
        >
          <ParallelRateDetailBody {...detailProps} />
        </div>
      ) : null}
    </div>
  );
}

export function ParallelRateWidget({ mode }: { mode: ParallelRateWidgetMode }) {
  const { data, loading, refreshing, error, refreshRate } =
    useParallelExchangeRate();

  const detailProps: DetailBodyProps = {
    data,
    loading,
    refreshing,
    error,
    onRefresh: () => void refreshRate(true),
  };

  if (mode === 'expanded') {
    return (
      <section
        aria-label="Tipo de cambio paralelo"
        className="mx-2.5 mb-2 rounded-xl border border-border bg-card p-3 shadow-subtle"
      >
        <ParallelRateDetailBody {...detailProps} />
      </section>
    );
  }

  const parallel = data?.available ? data.parallel : null;
  const compactValue = parallel
    ? formatExchangeRateValue(parallel.average)
    : loading
      ? '...'
      : '--.--';

  const statusDotClass = parallel
    ? data?.stale
      ? 'bg-warning'
      : 'bg-success'
    : 'bg-muted-foreground';

  if (mode === 'rail') {
    return (
      <ParallelRatePopoverShell
        wrapperClassName="mx-2 mb-2"
        panelClassName="bottom-0 left-full ml-2 w-64 p-3"
        detailProps={detailProps}
        renderTrigger={({ triggerRef, popoverOpen, popoverId, toggle }) => (
          <button
            ref={triggerRef}
            type="button"
            onClick={toggle}
            aria-expanded={popoverOpen}
            aria-controls={popoverId}
            aria-haspopup="dialog"
            title={
              parallel
                ? `TC Paralelo — Compra: ${formatExchangeRateValue(parallel.buy)} | Venta: ${formatExchangeRateValue(parallel.sell)} | Prom: ${compactValue}`
                : 'Ver tipo de cambio paralelo'
            }
            className="flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-brand-gold/40 bg-card px-1 py-1.5 text-center transition-colors hover:border-brand-gold hover:bg-accent-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span
                className={cn('h-1.5 w-1.5 rounded-full', statusDotClass)}
                aria-hidden="true"
              />
              TC
            </span>
            <span className="text-xs font-bold tabular-nums text-foreground">
              {compactValue}
            </span>
          </button>
        )}
      />
    );
  }

  return (
    <ParallelRatePopoverShell
      wrapperClassName=""
      panelClassName="right-0 top-full mt-2 w-72 max-w-[calc(100vw-5.5rem)] p-3.5"
      detailProps={detailProps}
      renderTrigger={({ triggerRef, popoverOpen, popoverId, toggle }) => (
        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-expanded={popoverOpen}
          aria-controls={popoverId}
          aria-haspopup="dialog"
          aria-label="Tipo de cambio paralelo"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-brand-gold/40 bg-surface-subtle px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-accent-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-3"
        >
          <span
            className={cn('h-2 w-2 rounded-full', statusDotClass)}
            aria-hidden="true"
          />
          <TrendingUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>TC {compactValue}</span>
        </button>
      )}
    />
  );
}
