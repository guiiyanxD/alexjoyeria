'use client';

import {
  buildWhatsappReservationUrl,
  formatCurrencyDisplay,
  type PaginationMeta,
  type PublicJewelShowcaseDto,
  type PublicShowcaseConfigDto,
  type PublicShowcaseSortOption,
} from '@alex-joyeria/shared-schemas';
import {
  ArrowDown,
  Check,
  Copy,
  Gem,
  LayoutDashboard,
  LogIn,
  MessageCircle,
  RotateCcw,
  Search,
  Store,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { HeroFacetCanvas } from '@/components/features/catalogo/hero-facet-canvas';
import { JewelImage } from '@/components/features/inventory/jewel-image';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemeToggleButton } from '@/components/ui/theme-toggle';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { cn, formatWeightGrams, getDefaultHomePath } from '@/lib/utils';

export default function PublicShowcasePage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [config, setConfig] = useState<PublicShowcaseConfigDto>({
    storeName: 'ALEX JOYERÍA',
    currencySymbol: '$',
    currencyCode: 'USD',
    displayDecimals: 0,
    whatsappPhone: null,
    whatsappMessageTemplate: null,
    categories: [],
    materials: [],
  });

  const [items, setItems] = useState<PublicJewelShowcaseDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [sortBy, setSortBy] = useState<PublicShowcaseSortOption>('newest');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal de Detalle y Zoom de Alta Resolución
  const [activeJewel, setActiveJewel] =
    useState<PublicJewelShowcaseDto | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);

  const catalogSectionRef = useRef<HTMLElement | null>(null);
  const scrollCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      scrollCleanupRef.current?.();
      scrollCleanupRef.current = null;
    };
  }, []);

  const scrollToCatalog = useCallback(() => {
    const targetEl = catalogSectionRef.current;
    if (!targetEl) return;

    scrollCleanupRef.current?.();
    scrollCleanupRef.current = null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targetTop = targetEl.getBoundingClientRect().top + window.scrollY;

    if (prefersReducedMotion) {
      window.scrollTo({ top: targetTop, behavior: 'auto' });
      targetEl.focus({ preventScroll: true });
      return;
    }

    const startY = window.scrollY;
    const distance = targetTop - startY;
    if (Math.abs(distance) < 4) {
      targetEl.focus({ preventScroll: true });
      return;
    }

    const durationMs = 800;
    let startTime: number | null = null;
    let rafId: number | null = null;
    let active = true;

    const cleanup = () => {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('wheel', cleanup);
      window.removeEventListener('touchstart', cleanup);
      if (scrollCleanupRef.current === cleanup) {
        scrollCleanupRef.current = null;
      }
    };

    scrollCleanupRef.current = cleanup;
    window.addEventListener('wheel', cleanup, { passive: true, once: true });
    window.addEventListener('touchstart', cleanup, { passive: true, once: true });

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (timestamp: number) => {
      if (!active) return;
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = easeInOutCubic(progress);

      window.scrollTo(0, startY + distance * eased);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        cleanup();
        targetEl.focus({ preventScroll: true });
      }
    };

    rafId = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  // Carga de configuración inicial del mostrador público
  useEffect(() => {
    let isCurrent = true;
    const loadConfig = async () => {
      try {
        const res = await apiRequest<PublicShowcaseConfigDto>(
          '/public/showcase/config',
        );
        if (isCurrent) {
          setConfig(res.data);
        }
      } catch {
        // Mantiene configuración base por defecto
      } finally {
        if (isCurrent) {
          setLoadingConfig(false);
        }
      }
    };
    void loadConfig();
    return () => {
      isCurrent = false;
    };
  }, []);

  // Consulta de piezas públicas disponibles
  const loadShowcase = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        sortBy,
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (selectedCategory) params.set('categoryId', selectedCategory);
      if (selectedMaterial) params.set('materialId', selectedMaterial);

      const res = await apiRequest<PublicJewelShowcaseDto[]>(
        `/public/showcase?${params.toString()}`,
      );
      setItems(res.data);
      if (res.meta) {
        setMeta(res.meta);
      }
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible cargar el catálogo de exhibición',
      );
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, debouncedSearch, selectedCategory, selectedMaterial]);

  useEffect(() => {
    void loadShowcase();
  }, [loadShowcase]);

  const hasActiveFilters = Boolean(
    debouncedSearch.trim() || selectedCategory || selectedMaterial,
  );

  const clearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSelectedCategory('');
    setSelectedMaterial('');
    setPage(1);
  };

  const openDetailModal = (jewel: PublicJewelShowcaseDto) => {
    setActiveJewel(jewel);
    setIsZoomed(false);
    setCopiedSku(false);
  };

  const closeDetailModal = () => {
    setActiveJewel(null);
    setIsZoomed(false);
    setCopiedSku(false);
  };

  const handleCopySku = async (sku: string) => {
    try {
      await navigator.clipboard.writeText(sku);
      setCopiedSku(true);
      setTimeout(() => setCopiedSku(false), 2000);
    } catch {
      // Ignorar fallo de portapapeles
    }
  };

  const generateWhatsAppUrl = (jewel: PublicJewelShowcaseDto) => {
    return buildWhatsappReservationUrl({
      whatsappPhone: config.whatsappPhone,
      template: config.whatsappMessageTemplate,
      context: {
        storeName: config.storeName,
        jewelName: jewel.name,
        sku: jewel.sku,
        price: formatCurrencyDisplay(
          jewel.salePrice,
          config.currencySymbol,
          config.displayDecimals,
        ),
        material: jewel.material.name,
        category: jewel.category.name,
        weight: formatWeightGrams(jewel.weightGrams),
      },
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero Inmersivo a Viewport Completo con Canvas de Facetas */}
      <section className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden border-b border-border/80 bg-background px-4 py-16 sm:px-6 lg:px-8">
        <HeroFacetCanvas />
        <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-[-0.015em] text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
            Exhibición de Alta Joyería
          </h1>

          <button
            type="button"
            onClick={scrollToCatalog}
            className="btn-gold-shine mt-8 inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full px-8 py-3 text-sm font-semibold shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-base"
          >
            <span>Explorar catálogo</span>
            <ArrowDown
              className="h-4 w-4 animate-[bounce_2.4s_ease-in-out_infinite] motion-reduce:animate-none"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* Barra de Filtros y Búsqueda */}
      <main
        ref={catalogSectionRef}
        id="catalogo-exhibicion"
        tabIndex={-1}
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 focus:outline-none"
      >
        <h2 className="sr-only">Catálogo de piezas en exhibición</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-subtle sm:grid-cols-2 lg:grid-cols-4">
            {/* Buscador */}
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                placeholder="Buscar por joya o referencia..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                aria-label="Buscar joyas por nombre o referencia"
              />
            </div>

            {/* Categoría */}
            <div>
              <Select
                aria-label="Filtrar por categoría"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Todas las categorías</option>
                {config.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            {/* Material */}
            <div>
              <Select
                aria-label="Filtrar por material"
                value={selectedMaterial}
                onChange={(e) => {
                  setSelectedMaterial(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Todos los materiales</option>
                {config.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </div>

            {/* Ordenamiento */}
            <div className="flex items-center gap-2">
              <Select
                aria-label="Ordenar joyas"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as PublicShowcaseSortOption);
                  setPage(1);
                }}
              >
                <option value="newest">Más recientes</option>
                <option value="sale_price_asc">Menor precio</option>
                <option value="sale_price_desc">Mayor precio</option>
                <option value="name_asc">Nombre A–Z</option>
              </Select>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={clearFilters}
                  aria-label="Restablecer filtros"
                  title="Restablecer filtros"
                  className="shrink-0"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </div>

          {/* Categorías en Chips Táctiles Rápidos */}
          {config.categories.length > 0 ? (
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 text-xs"
              role="group"
              aria-label="Filtrar por categoría"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === ''}
                onClick={() => {
                  setSelectedCategory('');
                  setPage(1);
                }}
                className={cn(
                  'inline-flex min-h-[44px] md:min-h-[36px] items-center rounded-full border px-4 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                  selectedCategory === ''
                    ? 'border-brand-gold bg-brand-gold/15 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                )}
              >
                Todas las piezas
              </button>
              {config.categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setPage(1);
                    }}
                    className={cn(
                      'inline-flex min-h-[44px] md:min-h-[36px] shrink-0 items-center rounded-full border px-4 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                      isActive
                        ? 'border-brand-gold bg-brand-gold/15 text-primary'
                        : 'border-border bg-card text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                    )}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Mensaje de Error */}
        {errorMsg ? (
          <div className="mt-6">
            <Alert tone="error" title="No fue posible conectar con el catálogo">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{errorMsg}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void loadShowcase()}
                >
                  Reintentar
                </Button>
              </div>
            </Alert>
          </div>
        ) : null}

        {/* Cuadrícula de Exhibición */}
        <section aria-label="Catálogo de piezas de joyería" className="mt-8">
          {loading || loadingConfig ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-[28px] border border-border/80 bg-card p-4 space-y-4"
                >
                  <Skeleton className="aspect-square w-full rounded-[20px]" />
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-7 w-24" />
                    <Skeleton className="h-9 w-24 rounded-full" />
                  </div>
                  <div className="space-y-2 border-t border-border/60 pt-3">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3.5 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : errorMsg ? null : items.length === 0 ? (
            /* Estado Vacío */
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card px-6 py-20 text-center shadow-subtle">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-brand-gold/40 bg-accent-surface text-brand-gold">
                <Gem className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                {hasActiveFilters
                  ? 'No hay piezas que coincidan con tus filtros'
                  : 'Próximamente nuevas piezas en exhibición'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                {hasActiveFilters
                  ? 'Prueba seleccionando otra categoría o limpiando la barra de búsqueda.'
                  : 'Nuestros orfebres están preparando nuevas creaciones. Visítanos pronto.'}
              </p>
              {hasActiveFilters ? (
                <div className="mt-6">
                  <Button type="button" variant="secondary" onClick={clearFilters}>
                    Restablecer filtros
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((jewel, index) => (
                <article
                  key={jewel.id}
                  tabIndex={0}
                  role="region"
                  aria-label={`Joya: ${jewel.name}`}
                  onClick={() => openDetailModal(jewel)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openDetailModal(jewel);
                    }
                  }}
                  className={cn(
                    'group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border bg-card p-4 shadow-subtle transition-all duration-300 hover:-translate-y-1 hover:border-brand-gold/60 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                    index === 0 ? 'gold-ring-border border-transparent' : 'border-border/80',
                  )}
                >
                  {/* Marco Galería Limpio 1:1 */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-[20px] bg-surface-subtle/60 ring-1 ring-inset ring-border/50">
                    <JewelImage
                      imagePath={jewel.imagePath}
                      alt={jewel.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      compactBadgeFrame
                      fallbackLabel="Pieza en mostrador"
                    />
                  </div>

                  {/* Primer bloque: Precio + Botón de Detalle */}
                  <div className="flex items-center justify-between gap-3 pt-4">
                    <span className="font-display text-2xl font-bold leading-none text-foreground tabular-nums">
                      {formatCurrencyDisplay(
                        jewel.salePrice,
                        config.currencySymbol,
                        config.displayDecimals,
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetailModal(jewel);
                      }}
                      aria-label={`Ver detalles de ${jewel.name}`}
                      className="inline-flex min-h-[44px] md:min-h-[36px] shrink-0 items-center justify-center rounded-full border border-border/80 bg-surface-subtle px-3.5 text-xs font-semibold text-foreground transition-all hover:border-brand-gold/50 hover:bg-accent-surface hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                    >
                      Ver detalles
                    </button>
                  </div>

                  {/* Jerarquía Editorial de la Joya (Sin SKU en card) */}
                  <div className="mt-3 flex flex-1 flex-col justify-between border-t border-border/60 pt-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                        {jewel.category.name}
                      </p>

                      <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                        {jewel.name}
                      </h3>
                    </div>

                    <p className="mt-2.5 text-xs text-muted-foreground tabular-nums">
                      {jewel.material.name} · {formatWeightGrams(jewel.weightGrams)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Paginación */}
        {meta.totalPages > 1 ? (
          <div className="mt-10 flex items-center justify-between border-t border-border/70 pt-5 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Página {meta.page} de {meta.totalPages} ({meta.total} piezas en
              exhibición)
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
      </main>

      {/* Modal Estandarizado de Detalle con CTA "Reservar" Visible de Inmediato */}
      {activeJewel ? (
        <Dialog
          open={Boolean(activeJewel)}
          onClose={closeDetailModal}
          title={activeJewel.name}
          description={
            <div className="flex flex-wrap items-center gap-2">
              <span>{activeJewel.category.name}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => void handleCopySku(activeJewel.sku)}
                aria-label={`Copiar SKU ${activeJewel.sku}`}
                title="Copiar SKU"
                className="inline-flex min-h-[44px] md:min-h-[32px] items-center gap-1.5 rounded-full border border-border/70 bg-surface-subtle/70 px-2.5 py-0.5 text-foreground transition-colors hover:border-brand-gold/50 hover:bg-accent-surface hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <strong className="font-bold tracking-wide tabular-nums">
                  {activeJewel.sku}
                </strong>
                {copiedSku ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-success">
                      Copiado
                    </span>
                  </>
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                )}
              </button>
              <span className="sr-only" aria-live="polite">
                {copiedSku ? `Código ${activeJewel.sku} copiado al portapapeles` : ''}
              </span>
            </div>
          }
          titleClassName="font-display text-xl font-bold sm:text-2xl"
          className="max-w-3xl overflow-hidden rounded-[28px] border-border/80"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-start">
            {/* Columna Izquierda: Visor Compacto con Zoom */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-surface-subtle/60 ring-1 ring-inset ring-border/60 md:col-span-5 md:aspect-square md:max-h-[300px]">
              <div
                className={cn(
                  'h-full w-full transition-transform duration-300 motion-reduce:transition-none',
                  isZoomed
                    ? 'scale-150 cursor-zoom-out'
                    : 'scale-100 cursor-zoom-in',
                )}
                onClick={() => setIsZoomed((z) => !z)}
                title={isZoomed ? 'Reducir zoom' : 'Click para ampliar'}
              >
                <JewelImage
                  imagePath={activeJewel.imagePath}
                  alt={activeJewel.name}
                  className="h-full w-full object-cover"
                  iconClassName="h-14 w-14"
                  fallbackLabel="Fotografía no disponible"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsZoomed((z) => !z)}
                aria-label={isZoomed ? 'Reducir imagen' : 'Ampliar imagen'}
                className="absolute bottom-3 right-3 flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-md backdrop-blur-md transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {isZoomed ? (
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Columna Derecha: Precio, Ficha Técnica y Acción de Reserva */}
            <div className="flex flex-col justify-between gap-4 md:col-span-7">
              {/* Precio destacado */}
              <div>
                <span className="font-display text-3xl font-bold leading-none text-foreground tabular-nums">
                  {formatCurrencyDisplay(
                    activeJewel.salePrice,
                    config.currencySymbol,
                    config.displayDecimals,
                  )}
                </span>
              </div>

              {/* Ficha Técnica Compacta */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border/80 bg-surface-subtle/60 p-3.5 text-xs sm:text-sm">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Categoría
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {activeJewel.category.name}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Material
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {activeJewel.material.name}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Peso
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                    {formatWeightGrams(activeJewel.weightGrams)}
                  </p>
                </div>
              </div>

              {/* Descripción acotada para no desplazar acciones */}
              {activeJewel.description ? (
                <div className="rounded-2xl border border-border/60 bg-surface-subtle/30 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Descripción
                  </p>
                  <p className="mt-1 max-h-24 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {activeJewel.description}
                  </p>
                </div>
              ) : null}

              {/* Acciones Visibles a Primera Vista */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border/70 pt-3.5">
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-[44px] rounded-full"
                  onClick={closeDetailModal}
                >
                  Cerrar
                </Button>
                <a
                  href={generateWhatsAppUrl(activeJewel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-shine inline-flex min-h-[48px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Reservar</span>
                </a>
              </div>
            </div>
          </div>
        </Dialog>
      ) : null}

      {/* Pie de Página Boutique */}
      <footer className="mt-16 border-t border-border/80 bg-surface-subtle/50 py-12 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            href="/catalogo"
            className="inline-flex items-center justify-center rounded-2xl p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            aria-label={`Inicio ${config.storeName}`}
          >
            <BrandLogo />
          </Link>

          <div className="space-y-1">
            <p className="font-semibold text-foreground">
              {config.storeName} · Alta Joyería y Orfebrería
            </p>
            <p>
              Exhibición sujeta a disponibilidad en tienda física. Precios oficiales
              en {config.currencyCode}.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <ThemeToggleButton className="rounded-full md:h-11 md:w-11 md:min-h-[44px] md:min-w-[44px]" />
            {isAuthLoading ? (
              <div
                className="h-11 w-28 shrink-0 animate-pulse rounded-full border border-border bg-surface-subtle"
                aria-hidden="true"
              />
            ) : user ? (
              <Link
                href={getDefaultHomePath(user.role)}
                className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-full border border-brand-gold/40 bg-accent-surface px-5 text-xs font-semibold text-accent-foreground transition-all hover:bg-accent-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                aria-label={`Ir a ${user.role === 'ADMIN' ? 'Panel Administrativo' : 'Punto de Venta'}`}
              >
                {user.role === 'ADMIN' ? (
                  <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {user.role === 'ADMIN' ? 'Panel Administrativo' : 'Punto de Venta'}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-full border border-border bg-card px-5 text-xs font-semibold text-foreground shadow-subtle transition-all hover:border-brand-gold/50 hover:bg-accent-surface hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                aria-label="Ingresar al sistema"
              >
                <LogIn className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Ingresar</span>
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
