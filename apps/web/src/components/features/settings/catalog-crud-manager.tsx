'use client';

import {
  createCategorySchema,
  createMaterialSchema,
  updateCategorySchema,
  updateMaterialSchema,
  type CategoryDto,
  type MaterialDto,
} from '@alex-joyeria/shared-schemas';
import { Check, Loader2, Pencil, Plus, Search, Tags, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { SettingsSubpageHeader } from '@/components/features/settings/settings-nav';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';

type CatalogItem = CategoryDto | MaterialDto;
type CatalogStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface CatalogCrudManagerProps {
  endpoint: 'categories' | 'materials';
  title: string;
  description: string;
  itemSingular: string;
  gender?: 'f' | 'm';
  placeholder: string;
}

function CatalogCrudContent({
  endpoint,
  title,
  description,
  itemSingular,
  gender = 'm',
  placeholder,
}: CatalogCrudManagerProps) {
  const searchParams = useSearchParams();
  const initialAction = searchParams.get('action');

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CatalogStatusFilter>('ALL');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const createInputRef = useRef<HTMLInputElement>(null);
  const editButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusedOnceRef = useRef(false);

  const isFem = gender === 'f';
  const createSchema =
    endpoint === 'categories' ? createCategorySchema : createMaterialSchema;
  const updateSchema =
    endpoint === 'categories' ? updateCategorySchema : updateMaterialSchema;

  const loadItems = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest<CatalogItem[]>(`/catalog-config/${endpoint}`);
      setItems(res.data);
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : `No se pudo cargar ${title.toLowerCase()}`,
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint, title]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (initialAction === 'create' && !focusedOnceRef.current) {
      focusedOnceRef.current = true;
      createInputRef.current?.focus();
    }
  }, [initialAction]);

  const activeCount = useMemo(
    () => items.filter((item) => item.isActive).length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'ACTIVE' && !item.isActive) return false;
      if (statusFilter === 'INACTIVE' && item.isActive) return false;
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [items, search, statusFilter]);

  const cancelEditing = (id: string) => {
    setRowError(null);
    setEditingId(null);
    requestAnimationFrame(() => {
      editButtonRefs.current[id]?.focus();
    });
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setRowError(null);
    setFeedbackMsg(null);

    const parsed = createSchema.safeParse({ name: newName });
    if (!parsed.success) {
      setCreateError(parsed.error.issues[0]?.message ?? 'Nombre inválido');
      return;
    }

    setCreating(true);
    try {
      await apiRequest(`/catalog-config/${endpoint}`, {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setNewName('');
      setFeedbackMsg(
        `"${parsed.data.name}" ${isFem ? 'agregada' : 'agregado'} a ${title.toLowerCase()}.`,
      );
      await loadItems();
    } catch (error) {
      setCreateError(
        error instanceof ApiClientError
          ? error.message
          : `No se pudo agregar ${isFem ? 'la' : 'el'} ${itemSingular}`,
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (id: string) => {
    if (busyId === id) return;
    setCreateError(null);
    setRowError(null);
    setFeedbackMsg(null);

    const parsed = updateSchema.safeParse({ name: editingName });
    if (!parsed.success) {
      setRowError(parsed.error.issues[0]?.message ?? 'Nombre inválido');
      return;
    }

    setBusyId(id);
    try {
      await apiRequest(`/catalog-config/${endpoint}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setEditingId(null);
      setFeedbackMsg(`Nombre actualizado a "${parsed.data.name}".`);
      await loadItems();
    } catch (error) {
      setRowError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo actualizar el elemento',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (item: CatalogItem) => {
    if (busyId === item.id) return;
    setCreateError(null);
    setRowError(null);
    setFeedbackMsg(null);
    setBusyId(item.id);
    try {
      await apiRequest(`/catalog-config/${endpoint}/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      setFeedbackMsg(
        !item.isActive
          ? `"${item.name}" ${isFem ? 'activada' : 'activado'}.`
          : `"${item.name}" ${isFem ? 'desactivada' : 'desactivado'} para nuevas joyas.`,
      );
      await loadItems();
    } catch (error) {
      setRowError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cambiar el estado',
      );
    } finally {
      setBusyId(null);
    }
  };

  const countLabel = isFem
    ? `${activeCount} activas de ${items.length} registradas`
    : `${activeCount} activos de ${items.length} registrados`;

  const actionAlertError = createError ?? rowError;

  return (
    <div className="space-y-6">
      <SettingsSubpageHeader
        title={title}
        description={
          loading || loadError ? description : `${description} · ${countLabel}`
        }
      />

      {feedbackMsg ? (
        <Alert tone="success" title="Catálogo actualizado">
          {feedbackMsg}
        </Alert>
      ) : null}

      {actionAlertError ? (
        <Alert tone="error" title="No se pudo completar la acción">
          {actionAlertError}
        </Alert>
      ) : null}

      {loadError ? (
        <Alert tone="error" title={`Error al cargar ${title.toLowerCase()}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[44px] sm:min-h-[36px]"
              onClick={() => void loadItems()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 shadow-subtle lg:grid-cols-12">
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="flex flex-col gap-2 sm:flex-row lg:col-span-6"
            >
              <Input
                ref={createInputRef}
                aria-label={`${isFem ? 'Nueva' : 'Nuevo'} ${itemSingular} en ${title}`}
                placeholder={placeholder}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError(null);
                }}
                aria-invalid={Boolean(createError)}
                required
              />
              <Button
                type="submit"
                isLoading={creating}
                className="min-h-[44px] shrink-0 sm:min-h-[40px]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Agregar {itemSingular}
              </Button>
            </form>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:col-span-6">
              <div className="relative sm:col-span-2">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label={`Buscar en ${title}`}
                  placeholder={`Filtrar ${title.toLowerCase()}...`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                aria-label={`Filtrar estado de ${title}`}
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as CatalogStatusFilter)
                }
              >
                <option value="ALL">Todos</option>
                <option value="ACTIVE">{isFem ? 'Activas' : 'Activos'}</option>
                <option value="INACTIVE">
                  {isFem ? 'Inactivas' : 'Inactivos'}
                </option>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2 rounded-xl border border-border bg-card p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <Tags
                className="mb-3 h-8 w-8 text-brand-gold"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-foreground">
                {items.length === 0
                  ? `Aún no hay registros en ${title.toLowerCase()}`
                  : 'Ningún elemento coincide con el filtro actual'}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {items.length === 0
                  ? `Agrega ${isFem ? 'la primera' : 'el primer'} ${itemSingular} para habilitarlo en inventario.`
                  : 'Limpia la búsqueda o cambia el filtro de estado para ver todo el catálogo.'}
              </p>
              <div className="mt-4">
                {items.length > 0 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="min-h-[44px] sm:min-h-[36px]"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('ALL');
                    }}
                  >
                    Limpiar filtros
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outlineGold"
                    size="sm"
                    className="min-h-[44px] sm:min-h-[36px]"
                    onClick={() => createInputRef.current?.focus()}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Agregar {isFem ? 'primera' : 'primer'} {itemSingular}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-subtle">
              {filteredItems.map((item) => {
                const isBusy = busyId === item.id;
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    {editingId === item.id ? (
                      <div className="flex flex-1 items-center gap-2">
                        <Input
                          aria-label={`Nuevo nombre para ${item.name}`}
                          value={editingName}
                          disabled={isBusy}
                          aria-invalid={Boolean(rowError)}
                          onChange={(e) => {
                            setEditingName(e.target.value);
                            if (rowError) setRowError(null);
                          }}
                          onKeyDown={(e) => {
                            if (isBusy) return;
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleRename(item.id);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelEditing(item.id);
                            }
                          }}
                          autoFocus
                          className="h-11 sm:h-9"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="secondary"
                          disabled={isBusy}
                          onClick={() => void handleRename(item.id)}
                          aria-label="Guardar nombre"
                          className="h-11 w-11 min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 sm:min-h-[36px] sm:min-w-[36px]"
                        >
                          {isBusy ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Check
                              className="h-4 w-4 text-success"
                              aria-hidden="true"
                            />
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => cancelEditing(item.id)}
                          aria-label="Cancelar edición"
                          className="h-11 w-11 min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 sm:min-h-[36px] sm:min-w-[36px]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="truncate font-medium text-foreground">
                            {item.name}
                          </span>
                          <Badge tone={item.isActive ? 'success' : 'neutral'}>
                            {item.isActive
                              ? isFem
                                ? 'Activa'
                                : 'Activo'
                              : isFem
                                ? 'Inactiva'
                                : 'Inactivo'}
                          </Badge>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            ref={(el) => {
                              editButtonRefs.current[item.id] = el;
                            }}
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            className="min-h-[44px] sm:min-h-[36px]"
                            onClick={() => {
                              setRowError(null);
                              setCreateError(null);
                              setEditingId(item.id);
                              setEditingName(item.name);
                            }}
                            aria-label={`Renombrar ${item.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Editar
                          </Button>
                          <Button
                            type="button"
                            variant={item.isActive ? 'secondary' : 'outlineGold'}
                            size="sm"
                            isLoading={isBusy}
                            className="min-h-[44px] sm:min-h-[36px]"
                            onClick={() => void handleToggleActive(item)}
                          >
                            {item.isActive ? 'Desactivar' : 'Activar'}
                          </Button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export function CatalogCrudManager(props: CatalogCrudManagerProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CatalogCrudContent {...props} />
    </Suspense>
  );
}
