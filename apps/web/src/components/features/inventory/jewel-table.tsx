'use client';

import {
  formatCurrencyDisplay,
  type JewelAdminDto,
  type JewelDto,
  type OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import { Eye, Gem, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatWeightGrams, getMediaUrl, getStockBadgeInfo } from '@/lib/utils';

interface JewelTableProps {
  jewels: JewelDto[];
  isAdmin: boolean;
  settings: OperationalSettingsDto;
  onSelectDetail: (jewel: JewelDto) => void;
  onEdit: (jewel: JewelDto) => void;
}

function isAdminJewel(jewel: JewelDto): jewel is JewelAdminDto {
  return 'arrivalPrice' in jewel && 'profit' in jewel;
}

export function JewelTable({
  jewels,
  isAdmin,
  settings,
  onSelectDetail,
  onEdit,
}: JewelTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-subtle">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <th className="sticky left-0 z-10 bg-surface-subtle px-4 py-3">Joya</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Categoría / Material</th>
              <th className="px-4 py-3 text-right">Peso</th>
              {isAdmin ? <th className="px-4 py-3 text-right">Llegada</th> : null}
              <th className="px-4 py-3 text-right">Venta</th>
              {isAdmin ? <th className="px-4 py-3 text-right">Ganancia</th> : null}
              <th className="px-4 py-3 text-center">Stock</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {jewels.map((jewel) => {
              const imgUrl = getMediaUrl(jewel.imagePath);
              const stockInfo = getStockBadgeInfo(jewel.stockStatus);
              const adminData = isAdmin && isAdminJewel(jewel) ? jewel : null;

              return (
                <tr
                  key={jewel.id}
                  className="transition-colors hover:bg-surface-subtle/60"
                >
                  <td className="sticky left-0 z-10 bg-card px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(jewel)}
                      className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold rounded-lg"
                    >
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={jewel.name}
                          className="h-12 w-12 shrink-0 rounded-lg border border-border object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-brand-gold">
                          <Gem className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                      <span className="font-medium text-foreground hover:text-primary">
                        {jewel.name}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {jewel.sku}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="gold">{jewel.category.name}</Badge>
                      <Badge tone="neutral">{jewel.material.name}</Badge>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">
                    {formatWeightGrams(jewel.weightGrams)}
                  </td>
                  {isAdmin ? (
                    <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">
                      {adminData
                        ? formatCurrencyDisplay(
                            adminData.arrivalPrice,
                            settings.currencySymbol,
                            settings.displayDecimals,
                          )
                        : '—'}
                    </td>
                  ) : null}
                  <td className="px-4 py-3 text-right font-semibold text-foreground tabular-nums">
                    {formatCurrencyDisplay(
                      jewel.salePrice,
                      settings.currencySymbol,
                      settings.displayDecimals,
                    )}
                  </td>
                  {isAdmin ? (
                    <td className="px-4 py-3 text-right font-semibold text-success tabular-nums">
                      {adminData
                        ? formatCurrencyDisplay(
                            adminData.profit,
                            settings.currencySymbol,
                            settings.displayDecimals,
                          )
                        : '—'}
                    </td>
                  ) : null}
                  <td className="px-4 py-3 text-center">
                    <Badge tone={stockInfo.tone} className="tabular-nums">
                      {jewel.stock} · {stockInfo.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onSelectDetail(jewel)}
                        aria-label={`Ver detalle de ${jewel.name}`}
                        title="Ver detalle y stock"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(jewel)}
                        aria-label={`Editar ${jewel.name}`}
                        title="Editar joya"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
