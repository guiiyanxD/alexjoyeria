'use client';

import {
  updateStoreSettingsSchema,
  type CategoryDto,
  type MaterialDto,
  type StoreSettingsDto,
} from '@alex-joyeria/shared-schemas';
import { Check, Pencil, Plus, Save, Tags, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';

interface CatalogManagerProps {
  title: string;
  endpoint: 'categories' | 'materials';
  items: Array<CategoryDto | MaterialDto>;
  placeholder: string;
  onRefresh: () => Promise<void>;
}

function CatalogManagerCard({
  title,
  endpoint,
  items,
  placeholder,
  onRefresh,
}: CatalogManagerProps) {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setErrorMsg(null);
    setCreating(true);
    try {
      await apiRequest(`/catalog-config/${endpoint}`, {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim() }),
      });
      setNewName('');
      await onRefresh();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo agregar el elemento',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!editingName.trim()) return;
    setErrorMsg(null);
    try {
      await apiRequest(`/catalog-config/${endpoint}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: editingName.trim() }),
      });
      setEditingId(null);
      await onRefresh();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo actualizar',
      );
    }
  };

  const handleToggleActive = async (item: CategoryDto | MaterialDto) => {
    setErrorMsg(null);
    try {
      await apiRequest(`/catalog-config/${endpoint}/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      await onRefresh();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cambiar el estado',
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Tags className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

        <form onSubmit={(e) => void handleCreate(e)} className="flex gap-2">
          <Input
            aria-label={`Nuevo elemento en ${title}`}
            placeholder={placeholder}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <Button type="submit" isLoading={creating}>
            <Plus className="h-4 w-4" />
            Agregar
          </Button>
        </form>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-surface-subtle p-4 text-center text-xs text-muted-foreground">
            No hay elementos registrados en {title.toLowerCase()}. Agrega el primero arriba.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
              >
                {editingId === item.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      aria-label={`Nuevo nombre para ${item.name}`}
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="h-8"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      onClick={() => void handleRename(item.id)}
                      aria-label="Guardar nombre"
                      className="h-8 w-8 min-h-[32px] min-w-[32px]"
                    >
                      <Check className="h-3.5 w-3.5 text-success" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancelar edición"
                      className="h-8 w-8 min-h-[32px] min-w-[32px]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate font-medium text-foreground">
                        {item.name}
                      </span>
                      <Badge tone={item.isActive ? 'success' : 'neutral'}>
                        {item.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditingName(item.name);
                        }}
                        aria-label={`Renombrar ${item.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleToggleActive(item)}
                      >
                        {item.isActive ? 'Desactivar' : 'Activar'}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const { refreshOperationalSettings } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [storeName, setStoreName] = useState('ALEX JOYERÍA');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [displayDecimals, setDisplayDecimals] = useState('0');
  const [defaultProfitAmount, setDefaultProfitAmount] = useState('150');
  const [lowStockThreshold, setLowStockThreshold] = useState('3');

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [materials, setMaterials] = useState<MaterialDto[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [settingsRes, catRes, matRes] = await Promise.all([
        apiRequest<StoreSettingsDto>('/settings'),
        apiRequest<CategoryDto[]>('/catalog-config/categories'),
        apiRequest<MaterialDto[]>('/catalog-config/materials'),
      ]);
      setStoreName(settingsRes.data.storeName);
      setCurrencyCode(settingsRes.data.currencyCode);
      setCurrencySymbol(settingsRes.data.currencySymbol);
      setDisplayDecimals(String(settingsRes.data.displayDecimals));
      setDefaultProfitAmount(String(settingsRes.data.defaultProfitAmount));
      setLowStockThreshold(String(settingsRes.data.lowStockThreshold));
      setCategories(catRes.data);
      setMaterials(matRes.data);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cargar la configuración',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = updateStoreSettingsSchema.safeParse({
      storeName,
      currencyCode,
      currencySymbol,
      displayDecimals: Number(displayDecimals),
      defaultProfitAmount: Number(defaultProfitAmount),
      lowStockThreshold: Number(lowStockThreshold),
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? 'Verifica los valores ingresados',
      );
      return;
    }

    setSaving(true);
    try {
      await apiRequest<StoreSettingsDto>('/settings', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      await refreshOperationalSettings();
      setSuccessMsg(
        'Parámetros actualizados. La nueva ganancia sugerida ya aplica al registrar joyas.',
      );
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo guardar la configuración',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Configuración y Catálogos
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Define la ganancia sugerida por defecto, moneda y taxonomía de joyas
        </p>
      </div>

      {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}
      {successMsg ? <Alert tone="success">{successMsg}</Alert> : null}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-foreground">
                Parámetros Financieros y Operativos
              </h2>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void handleSaveSettings(e)}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="set-store-name">Nombre de la tienda</Label>
                  <Input
                    id="set-store-name"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-currency">Código de moneda</Label>
                  <Input
                    id="set-currency"
                    required
                    value={currencyCode}
                    onChange={(e) =>
                      setCurrencyCode(e.target.value.toUpperCase())
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-symbol">Símbolo de moneda</Label>
                  <Input
                    id="set-symbol"
                    required
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-decimals">Decimales visibles en UI</Label>
                  <Select
                    id="set-decimals"
                    value={displayDecimals}
                    onChange={(e) => setDisplayDecimals(e.target.value)}
                  >
                    <option value="0">0 decimales (Ej. $1,250)</option>
                    <option value="2">2 decimales (Ej. $1,250.00)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-profit">
                    Ganancia sugerida por defecto ({currencyCode})
                  </Label>
                  <Input
                    id="set-profit"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={defaultProfitAmount}
                    onChange={(e) => setDefaultProfitAmount(e.target.value)}
                    className="tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-low-stock">
                    Umbral global de stock bajo
                  </Label>
                  <Input
                    id="set-low-stock"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="tabular-nums"
                  />
                </div>

                <div className="flex justify-end sm:col-span-2 lg:col-span-3 pt-2">
                  <Button type="submit" isLoading={saving}>
                    <Save className="h-4 w-4" />
                    Guardar Configuración
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <CatalogManagerCard
              title="Categorías de Joyas"
              endpoint="categories"
              items={categories}
              placeholder="Ej. Gargantillas"
              onRefresh={loadAll}
            />
            <CatalogManagerCard
              title="Materiales y Pureza"
              endpoint="materials"
              items={materials}
              placeholder="Ej. Oro Italiano 18K"
              onRefresh={loadAll}
            />
          </div>
        </>
      )}
    </div>
  );
}
