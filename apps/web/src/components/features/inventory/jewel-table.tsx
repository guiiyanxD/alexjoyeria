'use client';

import {
  formatCurrencyDisplay,
  type JewelDto,
  type OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import { Eye, Pencil } from 'lucide-react';
import { JewelImage } from '@/components/features/inventory/jewel-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  cn,
  formatMarginPercent,
  formatSignedProfit,
  formatWeightGrams,
  getStockBadgeInfo,
  isAdminJewel,
} from '@/lib/utils';

interface JewelTableProps {
  jewels: JewelDto[];
  isAdmin: boolean;
  settings: OperationalSettingsDto;
  onSelectDetail: (jewel: JewelDto) => void;
  onEdit: (jewel: JewelDto) => void;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: () => void;
}

export function JewelTable({
  jewels,
  isAdmin,
  settings,
  onSelectDetail,
  onEdit,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
}: JewelTableProps) {
  const isAllSelected =
    jewels.length > 0 && selectedIds.length === jewels.length;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-subtle">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {onToggleSelect && onToggleSelectAll ? (
                <th className="w-12 px-2 py-2 text-center">
                  <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      aria-label="Seleccionar todas las joyas"
                      checked={isAllSelected}
                      onChange={onToggleSelectAll}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-brand-gold focus:ring-offset-background"
                    />
                  </label>
                </th>
              ) : null}
              <th className="px-4 py-3">Joya</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Categoría / Material</th>
              <th className="px-4 py-3 text-center">Mostrador</th>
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
              const stockInfo = getStockBadgeInfo(jewel.stockStatus);
              const adminData = isAdmin && isAdminJewel(jewel) ? jewel : null;

              const isSelected = selectedIds.includes(jewel.id);

              return (
                <tr
                  key={jewel.id}
                  onClick={() => onSelectDetail(jewel)}
                  className={cn(
                    'group cursor-pointer transition-colors hover:bg-surface-subtle/60',
                    isSelected && 'bg-brand-gold/10 hover:bg-brand-gold/15',
                  )}
                >
                  {onToggleSelect ? (
                    <td
                      className="w-12 px-2 py-2 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Seleccionar ${jewel.name}`}
                          checked={isSelected}
                          onChange={() => onToggleSelect(jewel.id)}
                          className="h-4 w-4 rounded border-border text-primary focus:ring-brand-gold focus:ring-offset-background"
                        />
                      </label>
                    </td>
                  ) : null}
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDetail(jewel);
                      }}
                      className="flex items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle">
                        <JewelImage
                          imagePath={jewel.imagePath}
                          alt=""
                          className="h-full w-full object-cover"
                          iconClassName="h-5 w-5"
                        />
                      </div>
                      <span className="font-medium text-foreground group-hover:text-primary">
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
                  <td className="px-4 py-3 text-center">
                    <Badge tone={jewel.isPublished ? 'success' : 'neutral'}>
                      {jewel.isPublished ? 'Publicada' : 'Borrador'}
                    </Badge>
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
                  <td className="px-4 py-3 text-right font-display text-sm font-medium text-foreground tabular-nums">
                    {formatCurrencyDisplay(
                      jewel.salePrice,
                      settings.currencySymbol,
                      settings.displayDecimals,
                    )}
                  </td>
                  {isAdmin ? (
                    <td className="px-4 py-3 text-right tabular-nums">
                      {adminData ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span
                            className={cn(
                              'font-semibold',
                              adminData.profit >= 0 ? 'text-success' : 'text-destructive',
                            )}
                          >
                            {formatSignedProfit(adminData.profit, settings)}
                          </span>
                          <Badge
                            tone={adminData.marginPercent >= 0 ? 'success' : 'destructive'}
                            className="tabular-nums"
                          >
                            {formatMarginPercent(adminData.marginPercent)}
                          </Badge>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  ) : null}
                  <td className="px-4 py-3 text-center">
                    <Badge tone={stockInfo.tone} className="tabular-nums">
                      {jewel.stock} · {stockInfo.label}
                    </Badge>
                  </td>
                  <td
                    className="px-4 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onSelectDetail(jewel)}
                        aria-label={`Ver detalle de ${jewel.name}`}
                        title="Ver detalle y stock"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(jewel)}
                        aria-label={`Editar ${jewel.name}`}
                        title="Editar joya"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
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
