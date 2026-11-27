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
      className="max-w-md"
    >
      <div id="pos-printable-receipt" className="space-y-4 text-xs">
        {/* Cabecera del comprobante: Centrada y jerarquizada */}
        <div className="flex flex-col items-center border-b border-dashed border-border pb-4 text-center">
          <BrandLogo />
          <p className="mt-1 text-xs text-muted-foreground">
            {settings.storeName} · Casa Matriz
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="font-mono text-base font-bold text-foreground tabular-nums">
              TICKET N.º {sale.saleNumber}
            </span>
            <Badge tone={sale.status === 'COMPLETED' ? 'success' : 'destructive'}>
              {sale.status === 'COMPLETED' ? 'Completada' : 'Anulada'}
            </Badge>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-foreground tabular-nums">
            Fecha: {saleDateFormatted} · Hora: {saleTimeFormatted}
          </p>
        </div>

        {/* Metadatos de la venta (Cliente y Vendedor) en formato limpio sin cajas */}
        <div className="grid grid-cols-2 gap-3 border-b border-dashed border-border pb-3.5 text-xs">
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
          <div className="space-y-0.5 text-right">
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

        {/* Detalle de Joyas: Layout de ticket retail con nombre destacado en grande */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-dashed border-border pb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <span>Detalle de piezas</span>
            <span>Subtotal</span>
          </div>
          <div className="divide-y divide-dashed divide-border/60">
            {sale.items.map((item) => (
              <div key={item.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    {/* Nombre del ítem prominente y de mayor jerarquía */}
                    <p className="text-base font-bold leading-snug text-foreground">
                      {item.jewelName}
                    </p>
                    {/* SKU y características técnicas en tono sutil */}
                    <p className="text-xs text-muted-foreground tabular-nums">
                      SKU: <span className="font-mono">{item.jewelSku}</span> · {item.materialName}
                      {item.weightGrams ? ` · ${formatWeightGrams(item.weightGrams)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-base font-bold tabular-nums text-foreground">
                    {formatUsdSmart(item.lineTotal, settings)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                  <span>
                    {item.quantity} {item.quantity === 1 ? 'unidad' : 'unidades'} × {formatUsdSmart(item.unitPrice, settings)}
                  </span>
                  {item.unitDiscount > 0 ? (
                    <span className="font-medium text-success">
                      (Desc: -{formatUsdSmart(item.unitDiscount * item.quantity, settings)})
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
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
            <span className="text-lg font-extrabold text-foreground">
              {formatUsdSmart(sale.totalAmount, settings)}
            </span>
          </div>

          {paidInBob && sale.exchangeRate ? (
            <div className="my-1.5 space-y-1 rounded-lg bg-accent-surface/60 p-2.5">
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
