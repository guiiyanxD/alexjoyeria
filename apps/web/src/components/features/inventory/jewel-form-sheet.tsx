'use client';

import {
  adminUpdateJewelSchema,
  calculateProfit,
  calculateSuggestedSalePrice,
  createJewelSchema,
  formatCurrencyDisplay,
  sellerUpdateJewelSchema,
  type CategoryDto,
  type JewelAdminDto,
  type JewelDto,
  type MaterialDto,
  type OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import { ImagePlus, Sparkles } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Sheet } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { getMediaUrl } from '@/lib/utils';

interface JewelFormSheetProps {
  open: boolean;
  onClose: () => void;
  editingJewel: JewelDto | null;
  isAdmin: boolean;
  categories: CategoryDto[];
  materials: MaterialDto[];
  settings: OperationalSettingsDto;
  onSaved: () => Promise<void>;
}

function isAdminJewel(jewel: JewelDto): jewel is JewelAdminDto {
  return 'arrivalPrice' in jewel;
}

export function JewelFormSheet({
  open,
  onClose,
  editingJewel,
  isAdmin,
  categories,
  materials,
  settings,
  onSaved,
}: JewelFormSheetProps) {
  const isEditing = Boolean(editingJewel);
  const canEditFinancials = !isEditing || isAdmin;

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [weightGrams, setWeightGrams] = useState('');
  const [arrivalPrice, setArrivalPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [saleEditedManually, setSaleEditedManually] = useState(false);
  const [initialStock, setInitialStock] = useState('1');
  const [minStockAlert, setMinStockAlert] = useState('');

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setImageFile(null);

    if (editingJewel) {
      setSku(editingJewel.sku);
      setName(editingJewel.name);
      setDescription(editingJewel.description ?? '');
      setCategoryId(editingJewel.category.id);
      setMaterialId(editingJewel.material.id);
      setWeightGrams(String(editingJewel.weightGrams));
      setSalePrice(String(editingJewel.salePrice));
      setArrivalPrice(
        isAdmin && isAdminJewel(editingJewel)
          ? String(editingJewel.arrivalPrice)
          : '',
      );
      setSaleEditedManually(true);
      setMinStockAlert(
        editingJewel.minStockAlert !== null
          ? String(editingJewel.minStockAlert)
          : '',
      );
      setImagePreview(getMediaUrl(editingJewel.imagePath));
    } else {
      setSku('');
      setName('');
      setDescription('');
      setCategoryId(categories[0]?.id ?? '');
      setMaterialId(materials[0]?.id ?? '');
      setWeightGrams('');
      setArrivalPrice('');
      setSalePrice('');
      setSaleEditedManually(false);
      setInitialStock('1');
      setMinStockAlert('');
      setImagePreview(null);
    }
  }, [open, editingJewel, isAdmin, categories, materials]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleArrivalPriceChange = (value: string) => {
    setArrivalPrice(value);
    if (!isEditing && !saleEditedManually) {
      const parsedArrival = Number(value);
      if (value.trim() !== '' && Number.isFinite(parsedArrival) && parsedArrival >= 0) {
        const suggested = calculateSuggestedSalePrice(
          parsedArrival,
          settings.defaultProfitAmount,
        );
        setSalePrice(String(suggested));
      } else {
        setSalePrice('');
      }
    }
  };

  const applySuggestedPrice = () => {
    const parsedArrival = Number(arrivalPrice);
    if (Number.isFinite(parsedArrival) && parsedArrival >= 0) {
      setSalePrice(
        String(
          calculateSuggestedSalePrice(
            parsedArrival,
            settings.defaultProfitAmount,
          ),
        ),
      );
      setSaleEditedManually(false);
    }
  };

  const previewProfit = useMemo(() => {
    const a = Number(arrivalPrice);
    const s = Number(salePrice);
    if (
      arrivalPrice.trim() === '' ||
      salePrice.trim() === '' ||
      !Number.isFinite(a) ||
      !Number.isFinite(s)
    ) {
      return null;
    }
    return calculateProfit(s, a);
  }, [arrivalPrice, salePrice]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('La fotografía supera el límite de 5 MB');
      return;
    }
    setErrorMsg(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      let jewelId = editingJewel?.id;

      if (!isEditing) {
        const payload = createJewelSchema.parse({
          sku: sku.trim(),
          name,
          description: description.trim() ? description.trim() : null,
          categoryId,
          materialId,
          weightGrams: Number(weightGrams),
          arrivalPrice: Number(arrivalPrice),
          salePrice: Number(salePrice),
          initialStock: Number(initialStock),
          minStockAlert:
            minStockAlert.trim() !== '' ? Number(minStockAlert) : null,
        });

        const created = await apiRequest<JewelDto>('/jewels', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        jewelId = created.data.id;
      } else if (editingJewel && isAdmin) {
        const payload = adminUpdateJewelSchema.parse({
          sku: sku.trim(),
          name,
          description: description.trim() ? description.trim() : null,
          categoryId,
          materialId,
          weightGrams: Number(weightGrams),
          arrivalPrice: Number(arrivalPrice),
          salePrice: Number(salePrice),
          minStockAlert:
            minStockAlert.trim() !== '' ? Number(minStockAlert) : null,
        });

        await apiRequest<JewelDto>(`/jewels/${editingJewel.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else if (editingJewel) {
        const payload = sellerUpdateJewelSchema.parse({
          name,
          description: description.trim() ? description.trim() : null,
          categoryId,
          materialId,
          weightGrams: Number(weightGrams),
        });

        await apiRequest<JewelDto>(`/jewels/${editingJewel.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }

      if (jewelId && imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        await apiRequest<JewelDto>(`/jewels/${jewelId}/image`, {
          method: 'POST',
          body: formData,
        });
      }

      await onSaved();
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else if (error instanceof Error && 'issues' in error) {
        const zodErr = error as { issues: Array<{ message: string }> };
        setErrorMsg(
          zodErr.issues[0]?.message ?? 'Verifica los datos del formulario',
        );
      } else {
        setErrorMsg('No fue posible guardar la joya');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Joya' : 'Registrar Nueva Joya'}
      subtitle={
        isEditing
          ? `Código ${editingJewel?.sku}`
          : 'Completa los atributos técnicos y financieros de la pieza'
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

        {!isEditing && !isAdmin ? (
          <Alert tone="info">
            Modo escritura ciega: tras guardar la joya, el precio de llegada y la
            ganancia quedarán protegidos y visibles solo para el Administrador.
          </Alert>
        ) : null}

        {/* Fotografía */}
        <div className="space-y-2">
          <Label>Fotografía principal (opcional · máx. 5 MB)</Label>
          <div className="flex items-center gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Vista previa de joya"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 space-y-1.5">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-subtle hover:bg-surface-subtle focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-gold focus-within:ring-offset-2 focus-within:ring-offset-background">
                <ImagePlus className="h-4 w-4 text-primary" />
                <span>{imagePreview ? 'Cambiar foto' : 'Subir fotografía'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <p className="text-xs text-muted-foreground">
                JPG, PNG o WebP. Se optimiza automáticamente al guardar.
              </p>
            </div>
          </div>
        </div>

        {/* Datos principales */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="jewel-name">Nombre de la joya</Label>
            <Input
              id="jewel-name"
              required
              placeholder="Ej. Anillo Solitario Oro 18K"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {(!isEditing || isAdmin) ? (
            <div className="space-y-1.5">
              <Label htmlFor="jewel-sku">
                Código SKU {isEditing ? '' : '(opcional)'}
              </Label>
              <Input
                id="jewel-sku"
                placeholder="Autogenerado (JOY-0001)"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="jewel-weight">Peso en gramos (g)</Label>
            <Input
              id="jewel-weight"
              type="number"
              step="0.001"
              min="0.001"
              required
              placeholder="4.5"
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="jewel-category">Categoría</Label>
            <Select
              id="jewel-category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="jewel-material">Material</Label>
            <Select
              id="jewel-material"
              required
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
            >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="jewel-description">Descripción (opcional)</Label>
            <Textarea
              id="jewel-description"
              placeholder="Detalles de piedra, talla, acabado o estuche..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        {/* Sección Financiera (Creación o Admin en edición) */}
        {canEditFinancials ? (
          <div className="space-y-3 rounded-xl border border-brand-gold/35 bg-surface-subtle p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
                Precios ({settings.currencyCode})
              </p>
              <button
                type="button"
                onClick={applySuggestedPrice}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Sugerir (+
                {formatCurrencyDisplay(
                  settings.defaultProfitAmount,
                  settings.currencySymbol,
                  settings.displayDecimals,
                )}
                )
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="jewel-arrival">Precio de llegada</Label>
                <Input
                  id="jewel-arrival"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="300"
                  value={arrivalPrice}
                  onChange={(e) => handleArrivalPriceChange(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jewel-sale">Precio de venta</Label>
                <Input
                  id="jewel-sale"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="450"
                  value={salePrice}
                  onChange={(e) => {
                    setSalePrice(e.target.value);
                    setSaleEditedManually(true);
                  }}
                  className="tabular-nums"
                />
              </div>
            </div>

            {previewProfit !== null ? (
              <div className="flex items-center justify-between rounded-lg bg-card px-3 py-2 text-xs border border-border">
                <span className="text-muted-foreground">
                  Ganancia calculada en servidor:
                </span>
                <span
                  className={
                    previewProfit >= 0
                      ? 'font-semibold text-success tabular-nums'
                      : 'font-semibold text-destructive tabular-nums'
                  }
                >
                  {formatCurrencyDisplay(
                    previewProfit,
                    settings.currencySymbol,
                    settings.displayDecimals,
                  )}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Stock inicial y alerta */}
        {!isEditing || isAdmin ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {!isEditing ? (
              <div className="space-y-1.5">
                <Label htmlFor="jewel-stock">Stock inicial</Label>
                <Input
                  id="jewel-stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="jewel-min-alert">
                Alerta stock bajo (opcional)
              </Label>
              <Input
                id="jewel-min-alert"
                type="number"
                min="0"
                step="1"
                placeholder={`Global (${settings.lowStockThreshold})`}
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" isLoading={submitting}>
            {isEditing ? 'Guardar Cambios' : 'Guardar Joya'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
