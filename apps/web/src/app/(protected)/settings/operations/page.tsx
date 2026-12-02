'use client';

import { updateOperationalSettingsSchema } from '@alex-joyeria/shared-schemas';
import { Save } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SettingsSubpageHeader } from '@/components/features/settings/settings-nav';
import {
  parseStrictNumber,
  useStoreSettings,
} from '@/components/features/settings/use-store-settings';
import { WhatsappSettingsCard } from '@/components/features/settings/whatsapp-settings-card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export default function OperationsSettingsPage() {
  const {
    settings,
    loading,
    loadError,
    saving,
    submitError,
    setSubmitError,
    successMsg,
    setSuccessMsg,
    loadSettings,
    patchSettings,
    savePartialSettings,
  } = useStoreSettings('No se pudieron cargar los parámetros operativos');

  const [storeName, setStoreName] = useState('ALEX JOYERÍA');
  const [lowStockThreshold, setLowStockThreshold] = useState('3');
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!settings || initializedRef.current) return;
    initializedRef.current = true;
    setStoreName(settings.storeName);
    setLowStockThreshold(String(settings.lowStockThreshold));
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSuccessMsg(null);

    const parsed = updateOperationalSettingsSchema.safeParse({
      storeName,
      lowStockThreshold: parseStrictNumber(lowStockThreshold),
    });

    if (!parsed.success) {
      setSubmitError(
        parsed.error.issues[0]?.message ?? 'Verifica los valores ingresados',
      );
      return;
    }

    const updated = await savePartialSettings(
      parsed.data,
      'Parámetros operativos actualizados correctamente.',
      'No se pudo guardar la configuración operativa',
    );
    if (updated) {
      setStoreName(updated.storeName);
      setLowStockThreshold(String(updated.lowStockThreshold));
    }
  };

  return (
    <div className="space-y-6">
      <SettingsSubpageHeader
        title="Parámetros Operativos"
        description="Define la identidad de la tienda, el umbral de reposición y el canal de reservas por WhatsApp del catálogo público"
      />

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : loadError || !settings ? (
        <Alert tone="error" title="Error al cargar configuración operativa">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError ?? 'Configuración no disponible'}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadSettings()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : (
        <div className="space-y-6">
          {submitError ? (
            <Alert tone="error" title="No se pudo guardar">
              {submitError}
            </Alert>
          ) : null}

          {successMsg ? <Alert tone="success">{successMsg}</Alert> : null}

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-foreground">
                Identidad de Tienda y Control de Stock
              </h2>
            </CardHeader>
            <CardContent className="space-y-6">
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="ops-store-name">Nombre de la tienda</Label>
                  <Input
                    id="ops-store-name"
                    required
                    aria-invalid={Boolean(submitError)}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ops-low-stock">
                    Umbral global de stock bajo
                  </Label>
                  <Input
                    id="ops-low-stock"
                    type="number"
                    min="0"
                    step="1"
                    required
                    aria-invalid={Boolean(submitError)}
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="tabular-nums"
                  />
                  <p className="text-xs text-muted-foreground">
                    Se aplica a las piezas que no tengan una alerta mínima
                    individual configurada.
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-surface-subtle p-3.5 text-xs text-muted-foreground sm:col-span-2">
                  <span className="font-semibold text-foreground">
                    Sede operativa activa:
                  </span>{' '}
                  Casa Matriz (inventario único listo para futura expansión de
                  sucursales).
                </div>

                <div className="flex justify-end pt-2 sm:col-span-2">
                  <Button
                    type="submit"
                    isLoading={saving}
                    className="w-full sm:w-auto"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Guardar Parámetros Operativos
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <WhatsappSettingsCard settings={settings} onSave={patchSettings} />
        </div>
      )}
    </div>
  );
}
