'use client';

import {
  formatCurrencyDisplay,
  type CategoryDto,
  type MaterialDto,
  type StaffMemberDto,
  type StoreSettingsDto,
} from '@alex-joyeria/shared-schemas';
import {
  CircleDollarSign,
  Gem,
  Plus,
  SlidersHorizontal,
  Tags,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

interface HubSummaryState {
  settings: StoreSettingsDto;
  activeStaff: number;
  totalStaff: number;
  activeCategories: number;
  totalCategories: number;
  activeMaterials: number;
  totalMaterials: number;
}

export default function SettingsHubPage() {
  const [summary, setSummary] = useState<HubSummaryState | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [settingsRes, activeStaffRes, allStaffRes, catRes, matRes] =
        await Promise.all([
          apiRequest<StoreSettingsDto>('/settings'),
          apiRequest<StaffMemberDto[]>('/staff?page=1&limit=1&status=ACTIVE'),
          apiRequest<StaffMemberDto[]>('/staff?page=1&limit=1&status=ALL'),
          apiRequest<CategoryDto[]>('/catalog-config/categories'),
          apiRequest<MaterialDto[]>('/catalog-config/materials'),
        ]);

      setSummary({
        settings: settingsRes.data,
        activeStaff: activeStaffRes.meta?.total ?? activeStaffRes.data.length,
        totalStaff: allStaffRes.meta?.total ?? allStaffRes.data.length,
        activeCategories: catRes.data.filter((item) => item.isActive).length,
        totalCategories: catRes.data.length,
        activeMaterials: matRes.data.filter((item) => item.isActive).length,
        totalMaterials: matRes.data.length,
      });
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cargar el panel de configuración',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const inactiveStaff = summary
    ? Math.max(0, summary.totalStaff - summary.activeStaff)
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Centro de Configuración
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accesos directos a parámetros comerciales, equipo de tienda y
          catálogos independientes de ALEX JOYERÍA
        </p>
      </div>

      {errorMsg ? (
        <Alert tone="error" title="Error al cargar el panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[44px] sm:min-h-[36px]"
              onClick={() => void loadSummary()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : summary ? (
        <div className="space-y-8">
          <section
            aria-labelledby="settings-block-ops-finance"
            className="space-y-3"
          >
            <h2
              id="settings-block-ops-finance"
              className="text-base font-semibold text-foreground"
            >
              Operación y Finanzas
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-subtle">
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-brand-gold/35 bg-accent-surface text-primary">
                    <CircleDollarSign className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Parámetros Financieros
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Moneda de tienda, símbolo, decimales visibles y ganancia
                      sugerida al registrar joyas.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 tabular-nums">
                      <Badge tone="gold">
                        {summary.settings.currencyCode} (
                        {summary.settings.currencySymbol})
                      </Badge>
                      <Badge tone="neutral">
                        Ganancia +
                        {formatCurrencyDisplay(
                          summary.settings.defaultProfitAmount,
                          summary.settings.currencySymbol,
                          summary.settings.displayDecimals,
                        )}
                      </Badge>
                      <Badge tone="neutral">
                        {summary.settings.displayDecimals} decimales
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                  <Link
                    href="/settings/finance"
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'md' }),
                      'min-h-[44px] w-full sm:min-h-[40px] sm:w-auto',
                    )}
                  >
                    Configurar finanzas
                  </Link>
                </div>
              </div>

              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-foreground">
                    <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Parámetros Operativos
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Identidad comercial de la tienda y umbral global para
                      alertas de stock bajo.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 tabular-nums">
                      <Badge tone="neutral">{summary.settings.storeName}</Badge>
                      <Badge tone="warning">
                        Stock bajo &le; {summary.settings.lowStockThreshold} uds
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                  <Link
                    href="/settings/operations"
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'md' }),
                      'min-h-[44px] w-full sm:min-h-[40px] sm:w-auto',
                    )}
                  >
                    Configurar operación
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="settings-block-staff" className="space-y-3">
            <h2
              id="settings-block-staff"
              className="text-base font-semibold text-foreground"
            >
              Equipo y Accesos
            </h2>
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-subtle">
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-brand-gold/35 bg-accent-surface text-primary">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Gestión de Personal
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Alta de administradores y vendedores, activación inmediata
                      y restablecimiento de contraseñas.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 tabular-nums">
                      <Badge tone="success">
                        {summary.activeStaff} activos
                      </Badge>
                      {inactiveStaff > 0 ? (
                        <Badge tone="neutral">
                          {inactiveStaff} inactivos
                        </Badge>
                      ) : null}
                      <Badge tone="neutral">
                        {summary.totalStaff} registrados
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:pl-4">
                  <Link
                    href="/settings/staff"
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'md' }),
                      'min-h-[44px] sm:min-h-[40px]',
                    )}
                  >
                    Administrar personal
                  </Link>
                  <Link
                    href="/settings/staff?action=create"
                    className={cn(
                      buttonVariants({ variant: 'outlineGold', size: 'md' }),
                      'min-h-[44px] sm:min-h-[40px]',
                    )}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Nuevo usuario
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="settings-block-catalogs"
            className="space-y-3"
          >
            <h2
              id="settings-block-catalogs"
              className="text-base font-semibold text-foreground"
            >
              Catálogos de Joyería
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-subtle">
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-primary">
                    <Tags className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Categorías de Joyas
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Tipos de piezas disponibles en altas y filtros (Anillos,
                      Collares, Pulseras, etc.).
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 tabular-nums">
                      <Badge tone="success">
                        {summary.activeCategories} activas
                      </Badge>
                      <Badge tone="neutral">
                        {summary.totalCategories} total
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:pl-4">
                  <Link
                    href="/settings/categories"
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'md' }),
                      'min-h-[44px] sm:min-h-[40px]',
                    )}
                  >
                    Gestionar categorías
                  </Link>
                  <Link
                    href="/settings/categories?action=create"
                    className={cn(
                      buttonVariants({ variant: 'outlineGold', size: 'md' }),
                      'min-h-[44px] sm:min-h-[40px]',
                    )}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Nueva categoría
                  </Link>
                </div>
              </div>

              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-primary">
                    <Gem className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Materiales y Pureza
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Metales y leyes disponibles en catálogo (Oro 18K, Oro 24K,
                      Plata 925, etc.).
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 tabular-nums">
                      <Badge tone="success">
                        {summary.activeMaterials} activos
                      </Badge>
                      <Badge tone="neutral">
                        {summary.totalMaterials} total
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:pl-4">
                  <Link
                    href="/settings/materials"
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'md' }),
                      'min-h-[44px] sm:min-h-[40px]',
                    )}
                  >
                    Gestionar materiales
                  </Link>
                  <Link
                    href="/settings/materials?action=create"
                    className={cn(
                      buttonVariants({ variant: 'outlineGold', size: 'md' }),
                      'min-h-[44px] sm:min-h-[40px]',
                    )}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Nuevo material
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
