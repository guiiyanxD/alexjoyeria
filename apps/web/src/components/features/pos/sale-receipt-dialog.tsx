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
import {
  formatBobCurrency,
  formatUsdSmart,
  formatWeightGrams,
} from '@/lib/utils';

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

  const saleDate = new Date(sale.createdAt);
  const saleDateFormatted = saleDate.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const saleTimeFormatted = saleDate.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Dialog
      open={Boolean(sale)}
      onClose={onClose}
      title={`Comprobante de Venta ${sale.saleNumber}`}
      description={`${settings.storeName} · ${saleDateFormatted} ${saleTimeFormatted}`}
      className="max-w-xl"
    >
      <div id="pos-printable-receipt" className="space-y-4 text-xs">
        {/* Cabecera del comprobante con Logo, Fecha y N.º de Ticket */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-border pb-3.5">
          <div className="space-y-0.5">
            <BrandLogo />
            <p className="text-xs text-muted-foreground">
              {settings.storeName} · Casa Matriz
            </p>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                {sale.saleNumber}
              </span>
              <Badge tone={sale.status === 'COMPLETED' ? 'success' : 'destructive'}>
                {sale.status === 'COMPLETED' ? 'Completada' : 'Anulada'}
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground tabular-nums">
              Fecha: {saleDateFormatted} · {saleTimeFormatted}
            </p>
          </div>
        </div>

        {/* Metadatos de la venta (Cliente y Vendedor) sin bordes pesados */}
        <div className="grid grid-cols-1 gap-2.5 rounded-lg bg-surface-subtle/80 p-3 text-xs sm:grid-cols-2">
          <div className="space-y-0.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Cliente
            </span>
            <p className="font-semibold text-foreground">{sale.customerName}</p>
            {sale.customerPhone ? (
              <p className="text-muted-foreground tabular-nums">
                Tel. {sale.customerPhone}
              </p>
            ) : null}
          </div>
          <div className="space-y-0.5 sm:text-right">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Atendido por
            </span>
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

        {/* Detalle de Joyas: Nombre destacado, SKU y detalles sutiles debajo */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-dashed border-border text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Descripción de la joya</th>
                <th className="pb-2 font-medium text-right">Cant.</th>
                <th className="pb-2 font-medium text-right">Precio unit.</th>
                <th className="pb-2 font-medium text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-border/60">
              {sale.items.map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="py-2.5 pr-2">
                    <p className="text-sm font-semibold text-foreground">
                      {item.jewelName}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {item.jewelSku} · {item.materialName}
                      {item.weightGrams ? ` · ${formatWeightGrams(item.weightGrams)}` : ''}
                    </p>
                  </td>
                  <td className="py-2.5 px-2 text-right font-medium text-foreground tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums">
                    <span className="font-medium text-foreground">
                      {formatUsdSmart(item.unitPrice, settings)}
                    </span>
                    {item.unitDiscount > 0 ? (
                      <p className="text-xs text-muted-foreground line-through">
                        {formatUsdSmart(item.officialUnitPrice, settings)}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-bold text-foreground tabular-nums">
                    {formatUsdSmart(item.lineTotal, settings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totales y Liquidación */}
        <div className="space-y-1.5 border-t border-dashed border-border pt-3 text-xs tabular-nums">
          {sale.discountTotalAmount > 0 ? (
            <>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Subtotal catálogo ({settings.currencyCode})</span>
                <span>{formatUsdSmart(sale.subtotalAmount, settings)}</span>
              </div>
              <div className="flex items-center justify-between font-medium text-success">
                <span>Descuento aplicado</span>
                <span>-{formatUsdSmart(sale.discountTotalAmount, settings)}</span>
              </div>
            </>
          ) : null}

          <div className="flex items-baseline justify-between border-t border-dashed border-border/60 pt-2">
            <span className="text-sm font-bold text-foreground">
              Total Oficial ({settings.currencyCode})
            </span>
            <span className="text-base font-bold text-foreground">
              {formatUsdSmart(sale.totalAmount, settings)}
            </span>
          </div>

          {paidInBob && sale.exchangeRate ? (
            <div className="my-1 space-y-1 rounded-lg bg-accent-surface/60 p-2.5">
              <div className="flex items-center justify-between text-xs text-accent-foreground/80">
                <span>Tipo de cambio oficial</span>
                <span>
                  Bs {sale.exchangeRate.toFixed(2)} / {settings.currencySymbol}1
                </span>
              </div>
              <div className="flex items-baseline justify-between font-bold text-primary">
                <span className="text-xs">Total a pagar en Bolivianos</span>
                <span className="text-base">{formatBobCurrency(sale.paidTotalAmount)}</span>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between pt-1 text-muted-foreground">
            <span>Efectivo recibido</span>
            <span className="font-semibold text-foreground">
              {formatPaidCurrency(sale.amountTendered)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold text-success">
            <span>Vuelto entregado</span>
            <span>{formatPaidCurrency(sale.changeAmount)}</span>
          </div>
        </div>

        {/* Mensaje de cortesía */}
        <div className="border-t border-dashed border-border pt-3 text-center text-xs italic text-muted-foreground">
          ¡Gracias por su compra en ALEX JOYERÍA!
        </div>

        {/* Acciones de ventana e impresión */}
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
