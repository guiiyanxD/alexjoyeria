'use client';

import type {
  CategoryDto,
  JewelDto,
  JewelSortOption,
  MaterialDto,
  PaginationMeta,
  PublicationStatusFilter,
  StockStatusFilter,
} from '@alex-joyeria/shared-schemas';
import {
  EyeOff,
  Gem,
  Globe,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { JewelDetailSheet } from '@/components/features/inventory/jewel-detail-sheet';
import { JewelFormSheet } from '@/components/features/inventory/jewel-form-sheet';
import { JewelGrid } from '@/components/features/inventory/jewel-grid';
import { JewelTable } from '@/components/features/inventory/jewel-table';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

type ViewMode = 'grid' | 'table';

export default function InventoryPage() {
  const { user, operationalSettings } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [jewels, setJewels] = useState<JewelDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [materials, setMaterials] = useState<MaterialDto[]>([]);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [stockStatus, setStockStatus] = useState<StockStatusFilter>('ALL');
  const [publicationStatus, setPublicationStatus] =
    useState<PublicationStatusFilter>('ALL');
  const [sortBy, setSortBy] = useState<JewelSortOption>('newest');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingJewel, setEditingJewel] = useState<JewelDto | null>(null);
  const [detailJewel, setDetailJewel] = useState<JewelDto | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem('aj_inventory_view');
    if (saved === 'grid' || saved === 'table') {
      setViewMode(saved);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const handleViewChange = (next: ViewMode) => {
    setViewMode(next);
    window.localStorage.setItem('aj_inventory_view', next);
  };

  const loadCatalogs = useCallback(async () => {
    try {
      const [catRes, matRes] = await Promise.all([
        apiRequest<CategoryDto[]>('/catalog-config/categories?activeOnly=true'),
        apiRequest<MaterialDto[]>('/catalog-config/materials?activeOnly=true'),
      ]);
      setCategories(catRes.data);
      setMaterials(matRes.data);
    } catch {
      // Handled gracefully in filters/forms
    }
  }, []);

  const loadJewels = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setSelectedIds([]);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        stockStatus,
        sortBy,
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (categoryId) params.set('categoryId', categoryId);
      if (materialId) params.set('materialId', materialId);
      if (publicationStatus !== 'ALL') {
        params.set('publicationStatus', publicationStatus);
      }

      const res = await apiRequest<JewelDto[]>(`/jewels?${params.toString()}`);
      setJewels(res.data);
      if (res.meta) {
        setMeta(res.meta);
      }
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible cargar el inventario',
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    stockStatus,
    publicationStatus,
    sortBy,
    debouncedSearch,
    categoryId,
    materialId,
  ]);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    void loadJewels();
  }, [loadJewels]);

  const hasActiveFilters = Boolean(
    debouncedSearch.trim() ||
      categoryId ||
      materialId ||
      stockStatus !== 'ALL' ||
      publicationStatus !== 'ALL',
  );

  const clearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategoryId('');
    setMaterialId('');
    setStockStatus('ALL');
    setPublicationStatus('ALL');
    setSelectedIds([]);
    setPage(1);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === jewels.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(jewels.map((j) => j.id));
    }
  };

  const handleBulkPublish = async (isPublished: boolean) => {
    if (selectedIds.length === 0) return;
    setBulkUpdating(true);
    setErrorMsg(null);
    try {
      await apiRequest('/jewels/bulk-publish', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selectedIds, isPublished }),
      });
      setSelectedIds([]);
      await loadJewels();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Error al actualizar el estado de publicación en lote',
      );
    } finally {
      setBulkUpdating(false);
    }
  };

  const openCreate = () => {
    setEditingJewel(null);
    setFormOpen(true);
  };

  const openEdit = (jewel: JewelDto) => {
    setDetailJewel(null);
    setEditingJewel(jewel);
    setFormOpen(true);
  };

  const handleUpdatedFromDetail = (updated: JewelDto) => {
    setDetailJewel(updated);
    setJewels((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
  };

  return (
    <div className="space-y-6">
      {/* Cabecera Operativa (Sin Tarjetas KPI) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
            Inventario de Joyas
          </h1>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {loading
              ? 'Cargando catálogo...'
              : `${meta.total} ${meta.total === 1 ? 'joya registrada' : 'joyas registradas'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Cambiar vista de inventario"
            className="inline-flex rounded-full border border-border bg-surface-subtle p-1"
          >
            <button
              type="button"
              onClick={() => handleViewChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'inline-flex min-h-[44px] md:min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                viewMode === 'grid'
                  ? 'bg-card text-foreground shadow-subtle'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Cuadrícula
            </button>
            <button
              type="button"
              onClick={() => handleViewChange('table')}
              aria-pressed={viewMode === 'table'}
              className={cn(
                'inline-flex min-h-[44px] md:min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                viewMode === 'table'
                  ? 'bg-card text-foreground shadow-subtle'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Tabla
            </button>
          </div>

          <Button type="button" variant="goldShine" onClick={openCreate} className="rounded-full shadow-subtle">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva Joya
          </Button>
        </div>
      </div>

      {/* Barra de Búsqueda, Filtros y Ordenamiento */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3.5 shadow-subtle sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-[1.3fr_1.1fr_1.1fr_1fr_1fr_1.1fr]">
        <div className="relative sm:col-span-2 lg:col-span-2 xl:col-span-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Buscar nombre o SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            aria-label="Buscar joyas por nombre o SKU"
          />
        </div>

        <div className="lg:col-span-2 xl:col-span-1">
          <Select
            aria-label="Filtrar por categoría"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="lg:col-span-2 xl:col-span-1">
          <Select
            aria-label="Filtrar por material"
            value={materialId}
            onChange={(e) => {
              setMaterialId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos los materiales</option>
            {materials.map((mat) => (
              <option key={mat.id} value={mat.id}>
                {mat.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="lg:col-span-3 xl:col-span-1">
          <Select
            aria-label="Filtrar por estado de stock"
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value as StockStatusFilter);
              setPage(1);
            }}
          >
            <option value="ALL">Todo el stock</option>
            <option value="IN_STOCK">En stock</option>
            <option value="LOW_STOCK">Stock bajo</option>
            <option value="OUT_OF_STOCK">Agotado</option>
          </Select>
        </div>

        <div className="lg:col-span-3 xl:col-span-1">
          <Select
            aria-label="Filtrar por mostrador público"
            value={publicationStatus}
            onChange={(e) => {
              setPublicationStatus(e.target.value as PublicationStatusFilter);
              setPage(1);
            }}
          >
            <option value="ALL">Todo el mostrador</option>
            <option value="PUBLISHED">Publicadas</option>
            <option value="DRAFT">Borradores</option>
          </Select>
        </div>

        <div className="flex items-center gap-2 lg:col-span-3 xl:col-span-1">
          <Select
            aria-label="Ordenar joyas"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as JewelSortOption);
              setPage(1);
            }}
          >
            <option value="newest">Más recientes</option>
            <option value="stock_asc">Menor stock</option>
            <option value="name_asc">Nombre A–Z</option>
            <option value="sale_price_desc">Mayor precio</option>
            <option value="sale_price_asc">Menor precio</option>
          </Select>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clearFilters}
              aria-label="Limpiar filtros"
              title="Limpiar filtros"
              className="shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>

      {/* Estado de Error / Carga / Empty / Datos */}
      {errorMsg ? (
        <Alert tone="error" title="Error al cargar el inventario">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadJewels()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-xl border border-border bg-card p-4 space-y-3"
              >
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )
      ) : errorMsg ? null : jewels.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-brand-gold/40 bg-accent-surface text-brand-gold">
            <Gem className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-foreground">
            {hasActiveFilters
              ? 'No hay joyas que coincidan con tu búsqueda'
              : 'Aún no hay joyas registradas en el inventario'}
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? 'Prueba ajustando los filtros de categoría, material o estado de stock.'
              : 'Registra la primera pieza con su fotografía, peso, material y precio para comenzar a controlar tus existencias.'}
          </p>
          <div className="mt-5">
            {hasActiveFilters ? (
              <Button type="button" variant="secondary" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button type="button" onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Registrar primera joya
              </Button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <JewelGrid
          jewels={jewels}
          isAdmin={isAdmin}
          settings={operationalSettings}
          onSelectDetail={setDetailJewel}
          onEdit={openEdit}
        />
      ) : (
        <JewelTable
          jewels={jewels}
          isAdmin={isAdmin}
          settings={operationalSettings}
          onSelectDetail={setDetailJewel}
          onEdit={openEdit}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
        />
      )}

      {/* Barra Flotante de Acciones en Lote */}
      {selectedIds.length > 0 ? (
        <div
          role="toolbar"
          aria-label="Acciones masivas de inventario"
          className="fixed bottom-6 left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-brand-gold/40 bg-card/95 px-4 py-2.5 shadow-2xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-3 md:rounded-full md:gap-3"
        >
          <div className="flex items-center gap-2 border-r border-border pr-3 text-xs font-semibold text-foreground">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-brand-gold/40 bg-accent-surface text-accent-foreground text-xs font-bold tabular-nums">
              {selectedIds.length}
            </span>
            <span>
              {selectedIds.length === 1 ? 'seleccionada' : 'seleccionadas'}
            </span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleBulkPublish(true)}
            disabled={bulkUpdating}
            className="min-h-[44px] md:min-h-[32px] px-3 gap-1.5 text-xs font-medium"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            Publicar
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleBulkPublish(false)}
            disabled={bulkUpdating}
            className="min-h-[44px] md:min-h-[32px] px-3 gap-1.5 text-xs font-medium"
          >
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            Pasar a borrador
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSelectedIds([])}
            className="min-h-[44px] md:min-h-[32px] px-3 text-xs text-muted-foreground hover:text-foreground"
          >
            Deseleccionar
          </Button>
        </div>
      ) : null}

      {/* Paginación */}
      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Página {meta.page} de {meta.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      ) : null}

      <JewelFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingJewel={editingJewel}
        isAdmin={isAdmin}
        categories={categories}
        materials={materials}
        settings={operationalSettings}
        onSaved={loadJewels}
      />

      <JewelDetailSheet
        jewel={detailJewel}
        onClose={() => setDetailJewel(null)}
        isAdmin={isAdmin}
        settings={operationalSettings}
        onEdit={openEdit}
        onUpdated={handleUpdatedFromDetail}
        onDeleted={loadJewels}
      />
    </div>
  );
}
