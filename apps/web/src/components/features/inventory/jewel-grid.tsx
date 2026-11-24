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

interface JewelGridProps {
  jewels: JewelDto[];
  isAdmin: boolean;
  settings: OperationalSettingsDto;
  onSelectDetail: (jewel: JewelDto) => void;
  onEdit: (jewel: JewelDto) => void;
}

function isAdminJewel(jewel: JewelDto): jewel is JewelAdminDto {
  return 'arrivalPrice' in jewel && 'profit' in jewel;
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
        const imgUrl = getMediaUrl(jewel.imagePath);
        const stockInfo = getStockBadgeInfo(jewel.stockStatus);
        const adminData = isAdmin && isAdminJewel(jewel) ? jewel : null;

        return (
          <article
            key={jewel.id}
            className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-subtle transition-all duration-150 hover:border-brand-gold/60 hover:shadow-elevated"
          >
            <button
              type="button"
              onClick={() => onSelectDetail(jewel)}
              aria-label={`Ver detalle de ${jewel.name}`}
              className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              {imgUrl ? (
                <img
                  src={imgUrl}
                  alt={jewel.name}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-gold/30 bg-accent-surface text-brand-gold">
                    <Gem className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <span className="text-xs">Sin fotografía</span>
                </div>
              )}
              <div className="absolute left-2.5 top-2.5">
                <Badge tone="neutral" className="bg-card/90 backdrop-blur-sm tabular-nums">
                  {jewel.sku}
                </Badge>
              </div>
              <div className="absolute right-2.5 top-2.5">
                <Badge tone={stockInfo.tone}>{stockInfo.label}</Badge>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="gold">{jewel.category.name}</Badge>
                  <Badge tone="neutral">{jewel.material.name}</Badge>
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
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
                  <span className="text-base font-bold text-foreground tabular-nums">
                    {formatCurrencyDisplay(
                      jewel.salePrice,
                      settings.currencySymbol,
                      settings.displayDecimals,
                    )}
                  </span>
                </div>

                {adminData ? (
                  <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <span>
                      Llegada:{' '}
                      {formatCurrencyDisplay(
                        adminData.arrivalPrice,
                        settings.currencySymbol,
                        settings.displayDecimals,
                      )}
                    </span>
                    <span className="font-semibold text-success">
                      +
                      {formatCurrencyDisplay(
                        adminData.profit,
                        settings.currencySymbol,
                        settings.displayDecimals,
                      )}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-1 min-h-[44px] sm:min-h-[36px]"
                    onClick={() => onSelectDetail(jewel)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Detalle / Stock
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px]"
                    onClick={() => onEdit(jewel)}
                    aria-label={`Editar ${jewel.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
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
