'use client';

import {
  formatCurrencyDisplay,
  type AdjustableMovementType,
  type InventoryMovementDto,
  type JewelDto,
  type OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  EyeOff,
  Globe,
  History,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { JewelImage } from '@/components/features/inventory/jewel-image';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import {
  cn,
  formatMarginPercent,
  formatSignedProfit,
  formatWeightGrams,
  getStockBadgeInfo,
  isAdminJewel,
} from '@/lib/utils';

interface JewelDetailSheetProps {
  jewel: JewelDto | null;
  onClose: () => void;
  isAdmin: boolean;
  settings: OperationalSettingsDto;
  onEdit: (jewel: JewelDto) => void;
  onUpdated: (updatedJewel: JewelDto) => void;
  onDeleted: () => Promise<void>;
}

const MOVEMENT_LABELS: Record<InventoryMovementDto['type'], string> = {
  INITIAL_LOAD: 'Carga inicial',
  RESTOCK: 'Reposición',
  ADJUSTMENT_IN: 'Ajuste positivo',
  ADJUSTMENT_OUT: 'Salida',
  CORRECTION: 'Corrección',
  SALE: 'Venta POS',
  SALE_VOID: 'Anulación de venta',
};

const REASON_PRESETS = [
  'Reposición de proveedor',
  'Retiro para exhibición',
  'Salida por ajuste',
  'Conteo físico',
] as const;

function computeQuantityDelta(
  movementType: AdjustableMovementType,
  rawQuantity: string,
): number | null {
  if (!rawQuantity.trim()) {
    return null;
  }
  const parsedQty = Number(rawQuantity);
  if (!Number.isInteger(parsedQty) || parsedQty === 0) {
    return null;
  }
  if (movementType === 'RESTOCK' || movementType === 'ADJUSTMENT_IN') {
    return Math.abs(parsedQty);
  }
  if (movementType === 'ADJUSTMENT_OUT') {
    return -Math.abs(parsedQty);
  }
  return parsedQty;
}

export function JewelDetailSheet({
  jewel,
  onClose,
  isAdmin,
  settings,
  onEdit,
  onUpdated,
  onDeleted,
}: JewelDetailSheetProps) {
  const [movements, setMovements] = useState<InventoryMovementDto[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [movementsError, setMovementsError] = useState<string | null>(null);

  const [movementType, setMovementType] =
    useState<AdjustableMovementType>('RESTOCK');
  const [quantityInput, setQuantityInput] = useState('1');
  const [reason, setReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [togglingPublish, setTogglingPublish] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMovements = useCallback(async (jewelId: string) => {
    setLoadingMovements(true);
    setMovementsError(null);
    try {
      const res = await apiRequest<InventoryMovementDto[]>(
        `/jewels/${jewelId}/movements`,
      );
      setMovements(res.data);
    } catch (error) {
      setMovementsError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cargar el historial de movimientos',
      );
    } finally {
      setLoadingMovements(false);
    }
  }, []);

  const currentJewelId = jewel?.id ?? null;

  useEffect(() => {
    if (!currentJewelId) return;
    setConfirmDelete(false);
    setDeleteError(null);
    setAdjustError(null);
    setPublishError(null);
    setReason('');
    setQuantityInput('1');
    setMovementType('RESTOCK');
    void loadMovements(currentJewelId);
  }, [currentJewelId, loadMovements]);

  if (!jewel) {
    return null;
  }

  const stockInfo = getStockBadgeInfo(jewel.stockStatus);
  const adminData = isAdmin && isAdminJewel(jewel) ? jewel : null;

  const computedDelta = computeQuantityDelta(movementType, quantityInput);
  const previewNextStock =
    computedDelta !== null ? jewel.stock + computedDelta : null;
  const wouldBeNegative = previewNextStock !== null && previewNextStock < 0;

  const handleAdjustStock = async (e: FormEvent) => {
    e.preventDefault();
    setAdjustError(null);

    if (computedDelta === null) {
      setAdjustError('Ingresa una cantidad entera distinta de 0');
      return;
    }

    if (jewel.stock + computedDelta < 0) {
      setAdjustError(
        'No hay stock suficiente: el stock resultante no puede ser negativo',
      );
      return;
    }

    if (reason.trim().length < 3) {
      setAdjustError('Indica un motivo de al menos 3 caracteres');
      return;
    }

    setAdjusting(true);
    try {
      const res = await apiRequest<{
        jewel: JewelDto;
        movement: InventoryMovementDto;
      }>(`/jewels/${jewel.id}/stock-movements`, {
        method: 'POST',
        body: JSON.stringify({
          type: movementType,
          quantityDelta: computedDelta,
          reason: reason.trim(),
        }),
      });
      onUpdated(res.data.jewel);
      setMovementsError(null);
      setMovements((prev) => [res.data.movement, ...prev]);
      setReason('');
      setQuantityInput('1');
    } catch (error) {
      setAdjustError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible actualizar el stock',
      );
    } finally {
      setAdjusting(false);
    }
  };

  const handleSoftDelete = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiRequest(`/jewels/${jewel.id}`, { method: 'DELETE' });
      setConfirmDelete(false);
      await onDeleted();
      onClose();
    } catch (error) {
      setDeleteError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible eliminar la joya',
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!jewel) return;
    setTogglingPublish(true);
    setPublishError(null);
    try {
      const res = await apiRequest<JewelDto>(`/jewels/${jewel.id}/publish`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublished: !jewel.isPublished }),
      });
      onUpdated(res.data);
    } catch (error) {
      setPublishError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible cambiar el estado de publicación',
      );
    } finally {
      setTogglingPublish(false);
    }
  };

  return (
    <>
      <Sheet
        open={Boolean(jewel)}
        onClose={onClose}
        title={jewel.name}
        subtitle={`SKU ${jewel.sku} · ${jewel.category.name}`}
      >
        <div className="space-y-6">
          {/* Foto y Ficha */}
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-surface-subtle">
            <JewelImage
              imagePath={jewel.imagePath}
              alt={jewel.name}
              className="h-full w-full object-cover"
              iconClassName="h-10 w-10"
              fallbackLabel="Sin fotografía registrada"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="gold">{jewel.category.name}</Badge>
              <Badge tone="neutral">{jewel.material.name}</Badge>
              <Badge tone={jewel.isPublished ? 'success' : 'neutral'}>
                {jewel.isPublished ? 'Publicada' : 'Borrador'}
              </Badge>
              <Badge tone={stockInfo.tone} className="tabular-nums">
                Stock: {jewel.stock} · {stockInfo.label}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleTogglePublish()}
                isLoading={togglingPublish}
                title={
                  jewel.isPublished
                    ? 'Ocultar esta joya del mostrador público (/catalogo)'
                    : 'Hacer visible esta joya en el mostrador público (/catalogo)'
                }
              >
                {jewel.isPublished ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Pasar a borrador
                  </>
                ) : (
                  <>
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    Publicar
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onEdit(jewel)}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Editar
              </Button>
              {isAdmin ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setDeleteError(null);
                    setConfirmDelete(true);
                  }}
                  aria-label={`Eliminar ${jewel.name}`}
                  className="text-destructive hover:bg-destructive-surface hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </div>

          {publishError ? <Alert tone="error">{publishError}</Alert> : null}

          {/* Atributos */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Peso</p>
              <p className="font-semibold text-foreground tabular-nums">
                {formatWeightGrams(jewel.weightGrams)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Precio de venta</p>
              <p className="text-base font-bold text-foreground tabular-nums">
                {formatCurrencyDisplay(
                  jewel.salePrice,
                  settings.currencySymbol,
                  settings.displayDecimals,
                )}
              </p>
            </div>
            {adminData ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Precio de llegada
                  </p>
                  <p className="font-semibold text-foreground tabular-nums">
                    {formatCurrencyDisplay(
                      adminData.arrivalPrice,
                      settings.currencySymbol,
                      settings.displayDecimals,
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Ganancia y margen
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span
                      className={cn(
                        'font-semibold',
                        adminData.profit >= 0 ? 'text-success' : 'text-destructive',
                      )}
                    >
                      {formatSignedProfit(adminData.profit, settings)}
                    </span>
                    <Badge
                      tone={
                        adminData.marginPercent >= 0 ? 'success' : 'destructive'
                      }
                      className="tabular-nums"
                    >
                      {formatMarginPercent(adminData.marginPercent)}
                    </Badge>
                  </div>
                </div>
              </>
            ) : null}
            {jewel.description ? (
              <div className="col-span-2 border-t border-border pt-2">
                <p className="text-xs text-muted-foreground">Descripción</p>
                <p className="mt-0.5 text-xs leading-relaxed text-foreground">
                  {jewel.description}
                </p>
              </div>
            ) : null}
          </div>

          {/* Ajuste Rápido de Stock */}
          <form
            onSubmit={(e) => void handleAdjustStock(e)}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <h3 className="text-sm font-semibold text-foreground">
              Ajustar Stock
            </h3>

            {adjustError ? <Alert tone="error">{adjustError}</Alert> : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="movement-type">Tipo de movimiento</Label>
                <Select
                  id="movement-type"
                  value={movementType}
                  onChange={(e) => {
                    const nextType = e.target.value as AdjustableMovementType;
                    setMovementType(nextType);
                    setAdjustError(null);
                  }}
                >
                  <option value="RESTOCK">Reposición (+)</option>
                  <option value="ADJUSTMENT_IN">Ajuste positivo (+)</option>
                  <option value="ADJUSTMENT_OUT">Salida (-)</option>
                  <option value="CORRECTION">Corrección (+/-)</option>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="movement-qty">
                  {movementType === 'CORRECTION'
                    ? 'Delta (+/- unidades)'
                    : 'Cantidad'}
                </Label>
                <Input
                  id="movement-qty"
                  type="number"
                  step="1"
                  min={movementType === 'CORRECTION' ? undefined : '1'}
                  required
                  value={quantityInput}
                  onChange={(e) => {
                    setQuantityInput(e.target.value);
                    setAdjustError(null);
                  }}
                  aria-invalid={wouldBeNegative}
                  className="tabular-nums"
                />
              </div>
            </div>

            {/* Vista previa en vivo del stock resultante */}
            <div
              aria-live="polite"
              className={cn(
                'flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs tabular-nums',
                wouldBeNegative
                  ? 'border-destructive/40 bg-destructive-surface text-destructive'
                  : 'border-border bg-surface-subtle text-muted-foreground',
              )}
            >
              <span>
                Stock actual:{' '}
                <strong className="font-semibold text-foreground">
                  {jewel.stock}
                </strong>
              </span>
              {previewNextStock !== null ? (
                <span
                  className={cn(
                    'font-semibold',
                    wouldBeNegative
                      ? 'text-destructive'
                      : computedDelta && computedDelta > 0
                        ? 'text-success'
                        : 'text-foreground',
                  )}
                >
                  Nuevo stock: {previewNextStock}
                  {wouldBeNegative ? ' (no puede ser negativo)' : ''}
                </span>
              ) : (
                <span>Ingresa una cantidad entera distinta de 0</span>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="movement-reason">Motivo</Label>
              <Input
                id="movement-reason"
                required
                placeholder="Ej. Reposición de proveedor o retiro de vitrina"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setAdjustError(null);
                }}
              />
              <div
                role="group"
                aria-label="Motivos frecuentes"
                className="flex flex-wrap gap-1.5 pt-1"
              >
                {REASON_PRESETS.map((preset) => {
                  const isSelected = reason.trim() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReason(preset);
                        setAdjustError(null);
                      }}
                      aria-pressed={isSelected}
                      className={cn(
                        'inline-flex min-h-[44px] md:min-h-[32px] items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                        isSelected
                          ? 'border-brand-gold bg-accent-surface text-accent-foreground'
                          : 'border-border bg-card text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                      )}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              type="submit"
              size="sm"
              isLoading={adjusting}
              disabled={wouldBeNegative}
            >
              Registrar Movimiento
            </Button>
          </form>

          {/* Historial de Movimientos */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-foreground">
                Historial de Movimientos
              </h3>
            </div>

            {loadingMovements ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : movementsError ? (
              <Alert tone="error" title="No se pudo cargar el historial">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{movementsError}</span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void loadMovements(jewel.id)}
                  >
                    Reintentar
                  </Button>
                </div>
              </Alert>
            ) : movements.length === 0 ? (
              <p className="rounded-lg border border-border bg-surface-subtle p-4 text-center text-xs text-muted-foreground">
                No hay movimientos registrados para esta joya.
              </p>
            ) : (
              <ul className="space-y-2">
                {movements.map((mov) => {
                  const isPositive = mov.quantityDelta > 0;
                  return (
                    <li
                      key={mov.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-subtle p-3 text-xs"
                    >
                      <div className="flex items-start gap-2.5">
                        {isPositive ? (
                          <ArrowUpCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-success"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowDownCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                            aria-hidden="true"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-foreground">
                            {MOVEMENT_LABELS[mov.type]}{' '}
                            <span
                              className={
                                isPositive
                                  ? 'text-success tabular-nums'
                                  : 'text-destructive tabular-nums'
                              }
                            >
                              ({isPositive ? `+${mov.quantityDelta}` : mov.quantityDelta})
                            </span>
                          </p>
                          {mov.reason ? (
                            <p className="mt-0.5 text-muted-foreground">
                              {mov.reason}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {mov.user.fullName} ·{' '}
                            {new Date(mov.createdAt).toLocaleString('es-ES', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </p>
                        </div>
                      </div>
                      <Badge tone="neutral" className="shrink-0 tabular-nums">
                        {mov.previousStock} → {mov.newStock}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </Sheet>

      <Dialog
        open={confirmDelete}
        onClose={() => {
          if (!deleting) setConfirmDelete(false);
        }}
        title="Confirmar eliminación"
        description={`${jewel.name} · SKU ${jewel.sku}`}
      >
        <div className="space-y-4">
          {deleteError ? <Alert tone="error">{deleteError}</Alert> : null}
          <p className="text-sm text-muted-foreground">
            ¿Deseas retirar esta joya del catálogo activo? Dejará de mostrarse en
            el inventario, pero se conservará intacto su historial de movimientos.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={deleting}
              onClick={() => void handleSoftDelete()}
            >
              Sí, eliminar joya
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
