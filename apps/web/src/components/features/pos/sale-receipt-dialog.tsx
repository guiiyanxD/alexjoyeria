'use client';

import {
  type OperationalSettingsDto,
  type SaleDto,
} from '@alex-joyeria/shared-schemas';
import { Printer } from 'lucide-react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { formatBobCurrency, formatUsdSmart } from '@/lib/utils';

interface SaleReceiptDialogProps {
  sale: SaleDto | null;
  settings: OperationalSettingsDto;
  onClose: () => void;
  actionLabel?: string;
}

export function SaleReceiptDialog({
  sale,
  settings,
  onClose,
  actionLabel = 'Cerrar',
}: SaleReceiptDialogProps) {
  if (!sale) {
    return null;
  }

  const paidInBob = sale.paymentCurrency === 'BOB';
  const formatPaidCurrency = (amount: number) =>
    paidInBob
      ? formatBobCurrency(amount)
      : formatUsdSmart(amount, settings);

  return (
    <Dialog
      open={Boolean(sale)}
      onClose={onClose}
      title={`Comprobante ${sale.saleNumber}`}
      description={`${settings.storeName} · ${new Date(sale.createdAt).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}`}
      className="max-w-xl"
    >
      <div id="pos-printable-receipt" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="space-y-1">
            <BrandLogo />
            <p className="text-xs text-muted-foreground">
              Ticket N.º <strong className="text-foreground tabular-nums">{sale.saleNumber}</strong>
            </p>
          </div>
          <Badge tone={sale.status === 'COMPLETED' ? 'success' : 'destructive'}>
            {sale.status === 'COMPLETED' ? 'Completada' : 'Anulada'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface-subtle p-3.5 text-xs sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Cliente</p>
            <p className="font-semibold text-foreground">{sale.customerName}</p>
            {sale.customerPhone ? (
              <p className="text-muted-foreground tabular-nums">
                Tel. {sale.customerPhone}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-muted-foreground">Atendido por</p>
            <p className="font-semibold text-foreground">{sale.seller.fullName}</p>
            <p className="text-muted-foreground">
              Pago: Efectivo ({paidInBob ? 'Bs' : settings.currencyCode})
            </p>
          </div>
        </div>

        {sale.status === 'VOIDED' && sale.voidReason ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive-surface p-3 text-xs text-destructive">
            <p className="font-semibold">Venta anulada</p>
            <p className="mt-0.5">Motivo: {sale.voidReason}</p>
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-subtle text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Joya</th>
                <th className="px-3 py-2 font-medium text-right">Cant.</th>
                <th className="px-3 py-2 font-medium text-right">Precio</th>
                <th className="px-3 py-2 font-medium text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {sale.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-foreground">{item.jewelName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.jewelSku} · {item.materialName}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    <span>{formatUsdSmart(item.unitPrice, settings)}</span>
                    {item.unitDiscount > 0 ? (
                      <p className="text-xs text-muted-foreground line-through">
                        {formatUsdSmart(item.officialUnitPrice, settings)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-foreground tabular-nums">
                    {formatUsdSmart(item.lineTotal, settings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-1.5 rounded-xl border border-border bg-surface-subtle p-4 text-sm tabular-nums">
          {sale.discountTotalAmount > 0 ? (
            <>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Subtotal catálogo ({settings.currencyCode})</span>
                <span>{formatUsdSmart(sale.subtotalAmount, settings)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-success">
                <span>Descuento aplicado</span>
                <span>
                  -{formatUsdSmart(sale.discountTotalAmount, settings)}
                </span>
              </div>
            </>
          ) : null}
          <div className="flex items-center justify-between font-semibold text-foreground">
            <span>Total venta ({settings.currencyCode})</span>
            <span>{formatUsdSmart(sale.totalAmount, settings)}</span>
          </div>
          {paidInBob && sale.exchangeRate ? (
            <>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Tipo de cambio aplicado</span>
                <span>Bs {sale.exchangeRate.toFixed(2)} / {settings.currencySymbol}1</span>
              </div>
              <div className="flex items-center justify-between font-semibold text-primary">
                <span>Total en Bolivianos</span>
                <span>{formatBobCurrency(sale.paidTotalAmount)}</span>
              </div>
            </>
          ) : null}
          <div className="border-t border-border pt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Efectivo recibido</span>
            <span className="font-medium text-foreground">
              {formatPaidCurrency(sale.amountTendered)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold text-success">
            <span>Vuelto entregado</span>
            <span>{formatPaidCurrency(sale.changeAmount)}</span>
          </div>
        </div>

        <div className="no-print flex flex-col-reverse gap-2 border-t border-border pt-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {actionLabel}
          </Button>
          <Button type="button" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimir comprobante
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
