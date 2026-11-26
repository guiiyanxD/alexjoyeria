'use client';

import {
  SALE_STATUS_FILTERS,
  type PaginationMeta,
  type SaleAdminDto,
  type SaleDto,
  type SaleStatusFilter,
} from '@alex-joyeria/shared-schemas';
import {
  ArrowLeft,
  Ban,
  Receipt,
  RefreshCw,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { SaleReceiptDialog } from '@/components/features/pos/sale-receipt-dialog';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import {
  formatBobCurrency,
  formatMarginPercent,
  formatUsdSmart,
} from '@/lib/utils';

function isAdminSale(sale: SaleDto): sale is SaleAdminDto {
  return 'totalProfit' in sale && 'marginPercent' in sale;
}

const STATUS_FILTER_LABELS: Record<SaleStatusFilter, string> = {
  ALL: 'Todas las ventas',
  COMPLETED: 'Completadas',
  VOIDED: 'Anuladas',
};

export default function PosSalesHistoryPage() {
  const { user, operationalSettings } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [salesList, setSalesList] = useState<SaleDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<SaleStatusFilter>('ALL');

  const [selectedReceipt, setSelectedReceipt] = useState<SaleDto | null>(null);
  const [voidTarget, setVoidTarget] = useState<SaleDto | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState<string | null>(null);
  const [voiding, setVoiding] = useState(false);

  const loadSales = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      params.set('limit', '50');
      params.set('status', status);
      if (search.trim()) {
        params.set('search', search.trim());
      }
      const res = await apiRequest<SaleDto[]>(`/sales?${params.toString()}`);
      setSalesList(res.data);
      setMeta(res.meta ?? null);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible cargar el historial de ventas',
      );
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const handleVoidSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    if (voidReason.trim().length < 3) {
      setVoidError('Ingresa un motivo de al menos 3 caracteres');
      return;
    }

    setVoidError(null);
    setVoiding(true);
    try {
      await apiRequest<SaleDto>(`/sales/${voidTarget.id}/void`, {
        method: 'POST',
        body: JSON.stringify({ reason: voidReason.trim() }),
      });
      setVoidTarget(null);
      setVoidReason('');
      await loadSales();
    } catch (error) {
      setVoidError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible anular la venta',
      );
    } finally {
      setVoiding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Historial de Ventas
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? 'Consulta todas las ventas registradas, utilidad neta y anulaciones con restitución atómica.'
              : 'Consulta tus comprobantes emitidos y reimprime recibos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pos"
            className="inline-flex min-h-[44px] md:min-h-[36px] items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-subtle transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            <ArrowLeft className="h-4 w-4 text-primary" aria-hidden="true" />
            Volver al Punto de Venta
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadSales()}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Actualizar
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3.5 shadow-subtle sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por ticket (VTA-...) o cliente..."
            aria-label="Buscar ventas por ticket o cliente"
            className="pl-9"
          />
        </div>

        <Select
          aria-label="Filtrar ventas por estado"
          value={status}
          onChange={(e) => setStatus(e.target.value as SaleStatusFilter)}
        >
          {SALE_STATUS_FILTERS.map((opt) => (
            <option key={opt} value={opt}>
              {STATUS_FILTER_LABELS[opt]}
            </option>
          ))}
        </Select>
      </div>

      {errorMsg ? (
        <Alert tone="error" title="Error al cargar ventas">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadSales()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : salesList.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <Receipt
            className="mx-auto mb-2 h-8 w-8 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            Aún no hay ventas registradas con estos filtros
          </p>
          <Link
            href="/pos"
            className="mt-3 inline-flex min-h-[44px] md:min-h-[36px] items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-subtle hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            Ir al Punto de Venta
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Ticket / Fecha</th>
                  <th className="px-4 py-3 font-medium">Cliente</th>
                  {isAdmin ? (
                    <th className="px-4 py-3 font-medium">Vendedor</th>
                  ) : null}
                  <th className="px-4 py-3 font-medium">Pago / Cobro</th>
                  {isAdmin ? (
                    <th className="px-4 py-3 font-medium text-right">
                      Ganancia
                    </th>
                  ) : null}
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {salesList.map((sale) => {
                  const adminInfo = isAdmin && isAdminSale(sale) ? sale : null;
                  const paidInBob = sale.paymentCurrency === 'BOB';
                  const totalUnits = sale.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0,
                  );
                  return (
                    <tr
                      key={sale.id}
                      className="transition-colors hover:bg-surface-subtle/60"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground tabular-nums">
                          {sale.saleNumber}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {new Date(sale.createdAt).toLocaleString('es-ES', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {sale.customerName}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {totalUnits} {totalUnits === 1 ? 'pieza' : 'piezas'}
                          {sale.customerPhone ? ` · ${sale.customerPhone}` : ''}
                        </p>
                      </td>
                      {isAdmin ? (
                        <td className="px-4 py-3 text-xs text-foreground">
                          {sale.seller.fullName}
                        </td>
                      ) : null}
                      <td className="px-4 py-3 tabular-nums">
                        <p className="font-semibold text-foreground">
                          {formatUsdSmart(
                            sale.totalAmount,
                            operationalSettings,
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {paidInBob && sale.exchangeRate
                            ? `${formatBobCurrency(sale.paidTotalAmount)} (TC ${sale.exchangeRate.toFixed(2)})`
                            : `Efectivo ${operationalSettings.currencyCode}`}
                        </p>
                      </td>
                      {isAdmin ? (
                        <td className="px-4 py-3 text-right tabular-nums">
                          {adminInfo ? (
                            <div className="inline-flex flex-col items-end">
                              <span
                                className={
                                  adminInfo.totalProfit >= 0
                                    ? 'font-semibold text-success'
                                    : 'font-semibold text-destructive'
                                }
                              >
                                {formatUsdSmart(
                                  adminInfo.totalProfit,
                                  operationalSettings,
                                )}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {formatMarginPercent(adminInfo.marginPercent)}
                              </span>
                            </div>
                          ) : null}
                        </td>
                      ) : null}
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            sale.status === 'COMPLETED'
                              ? 'success'
                              : 'destructive'
                          }
                        >
                          {sale.status === 'COMPLETED'
                            ? 'Completada'
                            : 'Anulada'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedReceipt(sale)}
                          >
                            <Receipt
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Recibo
                          </Button>
                          {isAdmin && sale.status === 'COMPLETED' ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setVoidError(null);
                                setVoidReason('');
                                setVoidTarget(sale);
                              }}
                              className="text-destructive hover:bg-destructive-surface hover:text-destructive"
                            >
                              <Ban
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Anular
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {meta ? (
            <div className="border-t border-border bg-surface-subtle px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
              Mostrando {salesList.length} de {meta.total} ventas
            </div>
          ) : null}
        </div>
      )}

      <SaleReceiptDialog
        sale={selectedReceipt}
        settings={operationalSettings}
        onClose={() => setSelectedReceipt(null)}
      />

      <Dialog
        open={Boolean(voidTarget)}
        onClose={() => {
          if (!voiding) setVoidTarget(null);
        }}
        title={voidTarget ? `Anular ${voidTarget.saleNumber}` : 'Anular venta'}
        description="Esta acción restituirá automáticamente el stock al inventario en una transacción ACID."
      >
        <form onSubmit={(e) => void handleVoidSubmit(e)} className="space-y-4">
          {voidError ? <Alert tone="error">{voidError}</Alert> : null}
          <div className="space-y-1.5">
            <Label htmlFor="void-sale-reason">Motivo de anulación</Label>
            <Input
              id="void-sale-reason"
              required
              placeholder="Ej. Devolución inmediata o error de cobro"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
            />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={voiding}
              onClick={() => setVoidTarget(null)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="destructive" isLoading={voiding}>
              Confirmar Anulación
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
