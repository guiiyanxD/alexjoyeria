'use client';

import {
  formatCurrencyDisplay,
  updateFinancialSettingsSchema,
} from '@alex-joyeria/shared-schemas';
import { Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SettingsSubpageHeader } from '@/components/features/settings/settings-nav';
import {
  parseStrictNumber,
  useStoreSettings,
} from '@/components/features/settings/use-store-settings';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export default function FinanceSettingsPage() {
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
    savePartialSettings,
  } = useStoreSettings('No se pudieron cargar los parámetros financieros');

  const [currencyCode, setCurrencyCode] = useState('USD');
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [displayDecimals, setDisplayDecimals] = useState('0');
  const [defaultProfitAmount, setDefaultProfitAmount] = useState('150');

  useEffect(() => {
    if (!settings) return;
    setCurrencyCode(settings.currencyCode);
    setCurrencySymbol(settings.currencySymbol);
    setDisplayDecimals(String(settings.displayDecimals));
    setDefaultProfitAmount(String(settings.defaultProfitAmount));
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSuccessMsg(null);

    const parsed = updateFinancialSettingsSchema.safeParse({
      currencyCode,
      currencySymbol,
      displayDecimals: parseStrictNumber(displayDecimals),
      defaultProfitAmount: parseStrictNumber(defaultProfitAmount),
    });

    if (!parsed.success) {
      setSubmitError(
        parsed.error.issues[0]?.message ?? 'Verifica los valores ingresados',
      );
      return;
    }

    await savePartialSettings(
      parsed.data,
      'Parámetros financieros actualizados. Ya aplican en cálculos y visualización del inventario.',
      'No se pudo guardar la configuración financiera',
    );
  };

  const previewDecimals = parseStrictNumber(displayDecimals) || 0;
  const previewProfit = parseStrictNumber(defaultProfitAmount) || 0;
  const previewSymbol = currencySymbol.trim() || '$';

  return (
    <div className="space-y-6">
      <SettingsSubpageHeader
        title="Parámetros Financieros"
        description="Configura moneda de trabajo, decimales visibles en interfaz y ganancia sugerida por defecto"
      />

      {submitError ? (
        <Alert tone="error" title="No se pudo guardar">
          {submitError}
        </Alert>
      ) : null}

      {successMsg ? <Alert tone="success">{successMsg}</Alert> : null}

      {loading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : loadError ? (
        <Alert tone="error" title="Error al cargar configuración financiera">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[44px] sm:min-h-[36px]"
              onClick={() => void loadSettings()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">
              Moneda y Margen Sugerido
            </h2>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="fin-currency">Código de moneda</Label>
                <Input
                  id="fin-currency"
                  required
                  aria-invalid={Boolean(submitError)}
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fin-symbol">Símbolo de moneda</Label>
                <Input
                  id="fin-symbol"
                  required
                  aria-invalid={Boolean(submitError)}
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fin-decimals">Decimales visibles en UI</Label>
                <Select
                  id="fin-decimals"
                  value={displayDecimals}
                  onChange={(e) => setDisplayDecimals(e.target.value)}
                >
                  <option value="0">0 decimales (Ej. $1,250)</option>
                  <option value="2">2 decimales (Ej. $1,250.00)</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fin-profit">
                  Ganancia sugerida por defecto ({currencyCode || 'USD'})
                </Label>
                <Input
                  id="fin-profit"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  aria-invalid={Boolean(submitError)}
                  value={defaultProfitAmount}
                  onChange={(e) => setDefaultProfitAmount(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="rounded-lg border border-border bg-surface-subtle p-3.5 text-xs text-muted-foreground tabular-nums sm:col-span-2">
                <span className="font-semibold text-foreground">
                  Vista previa en alta de joya:
                </span>{' '}
                Si el precio de llegada es{' '}
                {formatCurrencyDisplay(1000, previewSymbol, previewDecimals)}, la
                sugerencia automática será{' '}
                <span className="font-semibold text-foreground">
                  {formatCurrencyDisplay(
                    1000 + previewProfit,
                    previewSymbol,
                    previewDecimals,
                  )}
                </span>{' '}
                (ganancia{' '}
                {formatCurrencyDisplay(
                  previewProfit,
                  previewSymbol,
                  previewDecimals,
                )}
                ).
              </div>

              <div className="flex justify-end pt-2 sm:col-span-2">
                <Button
                  type="submit"
                  isLoading={saving}
                  className="min-h-[44px] w-full sm:min-h-[40px] sm:w-auto"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Guardar Parámetros Financieros
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
