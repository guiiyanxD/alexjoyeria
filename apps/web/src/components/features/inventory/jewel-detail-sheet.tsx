'use client';

import {
  formatCurrencyDisplay,
  type AdjustableMovementType,
  type InventoryMovementDto,
  type JewelAdminDto,
  type JewelDto,
  type OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Gem,
  History,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { formatWeightGrams, getMediaUrl, getStockBadgeInfo } from '@/lib/utils';

interface JewelDetailSheetProps {
  jewel: JewelDto | null;
  onClose: () => void;
  isAdmin: boolean;
  settings: OperationalSettingsDto;
  onEdit: (jewel: JewelDto) => void;
  onUpdated: (updatedJewel: JewelDto) => void;
  onDeleted: () => Promise<void>;
}

function isAdminJewel(jewel: JewelDto): jewel is JewelAdminDto {
  return 'arrivalPrice' in jewel && 'profit' in jewel;
}

const MOVEMENT_LABELS: Record<InventoryMovementDto['type'], string> = {
  INITIAL_LOAD: 'Carga inicial',
  RESTOCK: 'Reposición',
  ADJUSTMENT_IN: 'Ajuste positivo',
  ADJUSTMENT_OUT: 'Salida',
  CORRECTION: 'Corrección',
};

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

  const [confirmDelete, setConfirmDelete] = useState(false);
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

  useEffect(() => {
    if (!jewel) return;
    setConfirmDelete(false);
    setAdjustError(null);
    setReason('');
    setQuantityInput('1');
    void loadMovements(jewel.id);
  }, [jewel, loadMovements]);

  if (!jewel) {
    return null;
  }

  const imgUrl = getMediaUrl(jewel.imagePath);
  const stockInfo = getStockBadgeInfo(jewel.stockStatus);
  const adminData = isAdmin && isAdminJewel(jewel) ? jewel : null;

  const handleAdjustStock = async (e: FormEvent) => {
    e.preventDefault();
    setAdjustError(null);

    const parsedQty = Number(quantityInput);
    if (!Number.isInteger(parsedQty) || parsedQty === 0) {
      setAdjustError('Ingresa una cantidad entera distinta de 0');
      return;
    }

    let quantityDelta = parsedQty;
    if (movementType === 'RESTOCK' || movementType === 'ADJUSTMENT_IN') {
      quantityDelta = Math.abs(parsedQty);
    } else if (movementType === 'ADJUSTMENT_OUT') {
      quantityDelta = -Math.abs(parsedQty);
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
          quantityDelta,
          reason: reason.trim(),
        }),
      });
      onUpdated(res.data.jewel);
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
    setDeleting(true);
    try {
      await apiRequest(`/jewels/${jewel.id}`, { method: 'DELETE' });
      await onDeleted();
      onClose();
    } catch (error) {
      setAdjustError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible eliminar la joya',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Sheet
      open={Boolean(jewel)}
      onClose={onClose}
      title={jewel.name}
      subtitle={`SKU ${jewel.sku} · ${jewel.category.name}`}
    >
      <div className="space-y-6">
        {/* Foto y Ficha */}
        <div className="overflow-hidden rounded-xl border border-border bg-surface-subtle">
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={jewel.name}
              className="aspect-[16/10] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <Gem className="h-10 w-10 text-brand-gold" />
              <span className="text-xs">Sin fotografía registrada</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="gold">{jewel.category.name}</Badge>
            <Badge tone="neutral">{jewel.material.name}</Badge>
            <Badge tone={stockInfo.tone} className="tabular-nums">
              Stock: {jewel.stock} · {stockInfo.label}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onEdit(jewel)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </Button>
            {isAdmin && !confirmDelete ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                aria-label="Eliminar joya"
                className="text-destructive hover:bg-destructive-surface hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        </div>

        {confirmDelete ? (
          <Alert tone="warning" title="Confirmar eliminación">
            <p className="mb-2">
              ¿Deseas retirar esta joya del catálogo activo? Su historial de
              movimientos se conservará.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                isLoading={deleting}
                onClick={() => void handleSoftDelete()}
              >
                Sí, eliminar
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancelar
              </Button>
            </div>
          </Alert>
        ) : null}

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
                <p className="text-xs text-muted-foreground">Ganancia</p>
                <p className="font-semibold text-success tabular-nums">
                  {formatCurrencyDisplay(
                    adminData.profit,
                    settings.currencySymbol,
                    settings.displayDecimals,
                  )}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({adminData.marginPercent}%)
                  </span>
                </p>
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
                onChange={(e) =>
                  setMovementType(e.target.value as AdjustableMovementType)
                }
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
                onChange={(e) => setQuantityInput(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="movement-reason">Motivo</Label>
              <Input
                id="movement-reason"
                required
                placeholder="Ej. Ingreso de proveedor o ajuste de vitrina"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" size="sm" isLoading={adjusting}>
            Registrar Movimiento
          </Button>
        </form>

        {/* Historial de Movimientos */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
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
            <Alert tone="error">{movementsError}</Alert>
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
                        <ArrowUpCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <ArrowDownCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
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
                        <p className="mt-1 text-[11px] text-muted-foreground">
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
  );
}
