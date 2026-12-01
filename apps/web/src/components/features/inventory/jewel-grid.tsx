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

interface JewelGridProps {
  jewels: JewelDto[];
  isAdmin: boolean;
  settings: OperationalSettingsDto;
  onSelectDetail: (jewel: JewelDto) => void;
  onEdit: (jewel: JewelDto) => void;
}

export function JewelGrid({
  jewels,
  isAdmin,
  settings,
  onSelectDetail,
  onEdit,
}: JewelGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {jewels.map((jewel) => {
        const stockInfo = getStockBadgeInfo(jewel.stockStatus);
        const adminData = isAdmin && isAdminJewel(jewel) ? jewel : null;

        return (
          <article
            key={jewel.id}
            onClick={() => onSelectDetail(jewel)}
            className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-subtle transition-all duration-200 hover:border-brand-gold/60 hover:shadow-elevated focus-within:ring-2 focus-within:ring-brand-gold"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
              <JewelImage
                imagePath={jewel.imagePath}
                alt={jewel.name}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                compactBadgeFrame
                fallbackLabel="Sin fotografía"
              />
              <div className="absolute left-2.5 top-2.5">
                <Badge tone="neutral" className="bg-card/90 backdrop-blur-sm tabular-nums">
                  {jewel.sku}
                </Badge>
              </div>
              <div className="absolute right-2.5 top-2.5">
                <Badge tone={stockInfo.tone}>{stockInfo.label}</Badge>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="gold">{jewel.category.name}</Badge>
                  <Badge tone="neutral">{jewel.material.name}</Badge>
                  <Badge tone={jewel.isPublished ? 'success' : 'neutral'}>
                    {jewel.isPublished ? 'Publicada' : 'Borrador'}
                  </Badge>
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                  {jewel.name}
                </h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Peso: {formatWeightGrams(jewel.weightGrams)} · Stock:{' '}
                  <span className="font-semibold text-foreground">
                    {jewel.stock}
                  </span>
                </p>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Venta</span>
                  <span className="font-display text-base font-medium text-foreground tabular-nums">
                    {formatCurrencyDisplay(
                      jewel.salePrice,
                      settings.currencySymbol,
                      settings.displayDecimals,
                    )}
                  </span>
                </div>

                {adminData ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                    <span>
                      Llegada:{' '}
                      {formatCurrencyDisplay(
                        adminData.arrivalPrice,
                        settings.currencySymbol,
                        settings.displayDecimals,
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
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
                  </div>
                ) : null}

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-1 min-h-[44px] md:min-h-[36px] rounded-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDetail(jewel);
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Detalle / Stock</span>
                    <span className="sr-only"> de {jewel.name}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px]"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(jewel);
                    }}
                    aria-label={`Editar ${jewel.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
