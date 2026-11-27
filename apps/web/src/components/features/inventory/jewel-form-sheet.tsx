'use client';

import {
  adminUpdateJewelSchema,
  calculateSuggestedSalePrice,
  createJewelSchema,
  formatCurrencyDisplay,
  MAX_JEWEL_IMAGE_BYTES,
  MAX_JEWEL_IMAGE_MB,
  sellerUpdateJewelSchema,
  type CategoryDto,
  type JewelDto,
  type MaterialDto,
  type OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import { ImagePlus, RefreshCw, X } from 'lucide-react';
import {
  useEffect,
  useRef,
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
import {
  getMediaUrl,
  isAdminJewel,
  validateUploadImageFile,
} from '@/lib/utils';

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
  const [persistedCreatedJewel, setPersistedCreatedJewel] =
    useState<JewelDto | null>(null);
  const activeJewel = editingJewel ?? persistedCreatedJewel;
  const isEditing = Boolean(activeJewel);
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
  const [isPublished, setIsPublished] = useState(true);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setPersistedCreatedJewel(null);
      return;
    }
    setPersistedCreatedJewel(null);
    setErrorMsg(null);
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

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
      setIsPublished(editingJewel.isPublished);
      setImagePreview(getMediaUrl(editingJewel.imagePath));
    } else {
      setSku('');
      setName('');
      setDescription('');
      setCategoryId('');
      setMaterialId('');
      setWeightGrams('');
      setArrivalPrice('');
      setSalePrice('');
      setSaleEditedManually(false);
      setInitialStock('1');
      setMinStockAlert('');
      setIsPublished(true);
      setImagePreview(null);
    }
  }, [open, editingJewel, isAdmin]);

  useEffect(() => {
    if (!open || editingJewel) {
      return;
    }
    setCategoryId((prev) => prev || categories[0]?.id || '');
    setMaterialId((prev) => prev || materials[0]?.id || '');
  }, [open, editingJewel, categories, materials]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const parsedArrival = Number(arrivalPrice);
  const canRecalculateSalePrice =
    arrivalPrice.trim() !== '' &&
    Number.isFinite(parsedArrival) &&
    parsedArrival > 0;

  const handleArrivalPriceChange = (value: string) => {
    setArrivalPrice(value);
    if (!saleEditedManually) {
      const nextArrival = Number(value);
      if (value.trim() !== '' && Number.isFinite(nextArrival) && nextArrival >= 0) {
        const suggested = calculateSuggestedSalePrice(
          nextArrival,
          settings.defaultProfitAmount,
        );
        setSalePrice(String(suggested));
      } else {
        setSalePrice('');
      }
    }
  };

  const applySuggestedPrice = () => {
    if (!canRecalculateSalePrice) {
      return;
    }
    setSalePrice(
      String(
        calculateSuggestedSalePrice(
          parsedArrival,
          settings.defaultProfitAmount,
        ),
      ),
    );
    setSaleEditedManually(false);
  };

  const clearSelectedImage = () => {
    setImageFile(null);
    setImagePreview(getMediaUrl(activeJewel?.imagePath) ?? null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setErrorMsg(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateUploadImageFile(file, MAX_JEWEL_IMAGE_BYTES);
    if (validationError) {
      setErrorMsg(validationError);
      event.target.value = '';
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
      let jewelId = activeJewel?.id;
      let resolvedSku = activeJewel?.sku ?? sku.trim();
      let createdInThisSubmit = false;

      if (!activeJewel) {
        const payload = createJewelSchema.parse({
          sku: sku.trim() ? sku.trim() : undefined,
          name,
          description: description.trim() ? description.trim() : null,
          categoryId,
          materialId,
          weightGrams: Number(weightGrams),
          arrivalPrice: Number(arrivalPrice),
          salePrice: Number(salePrice),
          isPublished,
          initialStock: Number(initialStock),
          minStockAlert:
            minStockAlert.trim() !== '' ? Number(minStockAlert) : null,
        });

        const created = await apiRequest<JewelDto>('/jewels', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        jewelId = created.data.id;
        resolvedSku = created.data.sku;
        createdInThisSubmit = true;
        setPersistedCreatedJewel(created.data);
        setSku(created.data.sku);
      } else if (isAdmin) {
        const payload = adminUpdateJewelSchema.parse({
          sku: sku.trim(),
          name,
          description: description.trim() ? description.trim() : null,
          categoryId,
          materialId,
          weightGrams: Number(weightGrams),
          arrivalPrice: Number(arrivalPrice),
          salePrice: Number(salePrice),
          isPublished,
          minStockAlert:
            minStockAlert.trim() !== '' ? Number(minStockAlert) : null,
        });

        await apiRequest<JewelDto>(`/jewels/${activeJewel.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        const payload = sellerUpdateJewelSchema.parse({
          name,
          description: description.trim() ? description.trim() : null,
          categoryId,
          materialId,
          weightGrams: Number(weightGrams),
          isPublished,
        });

        await apiRequest<JewelDto>(`/jewels/${activeJewel.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }

      if (jewelId && imageFile) {
        try {
          const formData = new FormData();
          formData.append('file', imageFile);
          await apiRequest<JewelDto>(`/jewels/${jewelId}/image`, {
            method: 'POST',
            body: formData,
          });
        } catch (uploadError) {
          if (createdInThisSubmit) {
            await onSaved();
          }
          const reason =
            uploadError instanceof ApiClientError
              ? uploadError.message
              : 'No fue posible subir la fotografía';
          setErrorMsg(
            `La joya ${resolvedSku} ya quedó guardada, pero falló la carga de imagen (${reason}). Puedes cambiar o quitar la foto e intentar de nuevo sin duplicar el registro.`,
          );
          return;
        }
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
          ? `Código ${activeJewel?.sku}`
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
          <Label>
            Fotografía principal (opcional · máx. {MAX_JEWEL_IMAGE_MB} MB)
          </Label>
          <div className="flex items-center gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Vista previa de joya"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-[44px] md:min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-subtle hover:bg-surface-subtle focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-gold focus-within:ring-offset-2 focus-within:ring-offset-background">
                  <ImagePlus className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{imagePreview ? 'Cambiar foto' : 'Subir fotografía'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {imageFile ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearSelectedImage}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Quitar foto
                  </Button>
                ) : null}
              </div>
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

          <div className="space-y-1.5">
            <Label htmlFor="jewel-sku">Código SKU</Label>
            <Input
              id="jewel-sku"
              readOnly
              disabled
              value={
                isEditing
                  ? sku
                  : 'Autogenerado por el sistema'
              }
              className="cursor-not-allowed bg-surface-subtle font-mono text-muted-foreground tabular-nums"
            />
            <p className="text-xs text-muted-foreground">
              {isEditing
                ? 'Identificador único e inmutable de la joya.'
                : 'El código único (ej. JOY-0001) se asignará automáticamente al guardar.'}
            </p>
          </div>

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
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Precios ({settings.currencyCode})
            </p>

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
                <div className="flex items-center gap-2">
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
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    onClick={applySuggestedPrice}
                    disabled={!canRecalculateSalePrice}
                    aria-label="Restablecer precio de venta sugerido"
                    title={
                      canRecalculateSalePrice
                        ? `Calcular precio sugerido (+${formatCurrencyDisplay(
                            settings.defaultProfitAmount,
                            settings.currencySymbol,
                            settings.displayDecimals,
                          )})`
                        : 'Ingresa un precio de llegada mayor a 0 para calcular el sugerido'
                    }
                    className="shrink-0"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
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

        {/* Publicación en Mostrador */}
        <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-surface-subtle p-3.5 transition-colors">
          <input
            id="jewel-is-published"
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-brand-gold focus:ring-offset-background"
          />
          <div className="space-y-0.5">
            <Label
              htmlFor="jewel-is-published"
              className="cursor-pointer text-sm font-medium text-foreground"
            >
              Publicar en el mostrador público de inmediato
            </Label>
            <p className="text-xs text-muted-foreground">
              {isPublished
                ? 'Visible en la exhibición digital (/catalogo) si cuenta con existencias en tienda.'
                : 'Se guardará como borrador; solo será visible en el inventario interno del personal.'}
            </p>
          </div>
        </div>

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
