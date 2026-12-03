'use client';

import {
  createSaleSchema,
  formatExchangeRateValue,
  hasAtMostTwoDecimals,
  PAYMENT_CURRENCIES,
  PAYMENT_METHODS,
  roundMoney2,
  type JewelDto,
  type OperationalSettingsDto,
  type PaymentCurrency,
  type PaymentMethod,
} from '@alex-joyeria/shared-schemas';
import {
  Banknote,
  CheckCircle2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useParallelExchangeRate } from '@/lib/exchange-rate-context';
import { cn, formatBobCurrency, formatUsdSmart } from '@/lib/utils';

export interface PosCartItem {
  jewel: JewelDto;
  quantity: number;
  unitDiscount: number;
  unitDiscountInput: string;
}

interface PosTicketPanelProps {
  cart: PosCartItem[];
  settings: OperationalSettingsDto;
  idempotencyKey: string;
  isCasualCustomer: boolean;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  paymentCurrency: PaymentCurrency;
  exchangeRateInput: string;
  amountTenderedInput: string;
  submitting: boolean;
  errorMsg: string | null;
  stockConflictError: boolean;
  onUpdateQuantity: (jewelId: string, nextQty: number) => void;
  onUpdateDiscount: (jewelId: string, rawInput: string) => void;
  onRemoveItem: (jewelId: string) => void;
  onClearCart: () => void;
  onToggleCasualCustomer: () => void;
  onCustomerNameChange: (value: string) => void;
  onCustomerPhoneChange: (value: string) => void;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onPaymentCurrencyChange: (currency: PaymentCurrency) => void;
  onExchangeRateChange: (value: string) => void;
  onAmountTenderedChange: (value: string) => void;
  onRefreshCatalog: () => Promise<void>;
  onCheckout: () => Promise<void>;
}

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
};

function getDiscountValidationError(
  rawInput: string,
  salePrice: number,
): string | null {
  const normalized = rawInput.trim().replace(',', '.');
  if (normalized === '') {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 'Ingresa un descuento válido no negativo';
  }
  if (!hasAtMostTwoDecimals(parsed)) {
    return 'Máximo 2 decimales permitidos';
  }
  if (parsed > salePrice + 1e-6) {
    return 'El descuento no puede superar el precio de venta';
  }
  return null;
}

export function PosTicketPanel({
  cart,
  settings,
  idempotencyKey,
  isCasualCustomer,
  customerName,
  customerPhone,
  paymentMethod,
  paymentCurrency,
  exchangeRateInput,
  amountTenderedInput,
  submitting,
  errorMsg,
  stockConflictError,
  onUpdateQuantity,
  onUpdateDiscount,
  onRemoveItem,
  onClearCart,
  onToggleCasualCustomer,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onPaymentMethodChange,
  onPaymentCurrencyChange,
  onExchangeRateChange,
  onAmountTenderedChange,
  onRefreshCatalog,
  onCheckout,
}: PosTicketPanelProps) {
  const { data: parallelRate } = useParallelExchangeRate();
  const parallelQuote = parallelRate?.available ? parallelRate.parallel : null;
  const [fieldErrors, setFieldErrors] = useState<{
    customerName?: string;
    customerPhone?: string;
    exchangeRate?: string;
    amountTendered?: string;
  }>({});

  const discountErrorsByJewel = new Map<string, string>();
  for (const item of cart) {
    const err = getDiscountValidationError(
      item.unitDiscountInput,
      item.jewel.salePrice,
    );
    if (err) {
      discountErrorsByJewel.set(item.jewel.id, err);
    }
  }

  const subtotalUsd = roundMoney2(
    cart.reduce((sum, item) => sum + item.jewel.salePrice * item.quantity, 0),
  );
  const discountTotalUsd = roundMoney2(
    cart.reduce((sum, item) => sum + item.unitDiscount * item.quantity, 0),
  );
  const totalUsd = roundMoney2(
    cart.reduce(
      (sum, item) =>
        sum + (item.jewel.salePrice - item.unitDiscount) * item.quantity,
      0,
    ),
  );

  const parsedRate = Number(exchangeRateInput);
  const isRateValid =
    paymentCurrency === 'USD' ||
    (exchangeRateInput.trim() !== '' &&
      Number.isFinite(parsedRate) &&
      parsedRate > 0 &&
      hasAtMostTwoDecimals(parsedRate));

  const paidTotal =
    paymentCurrency === 'USD'
      ? totalUsd
      : isRateValid
        ? roundMoney2(totalUsd * parsedRate)
        : null;

  const parsedTendered = Number(amountTenderedInput);
  const isTenderedValid =
    amountTenderedInput.trim() !== '' &&
    Number.isFinite(parsedTendered) &&
    parsedTendered >= 0 &&
    hasAtMostTwoDecimals(parsedTendered);

  const changeAmount =
    paidTotal !== null && isTenderedValid
      ? roundMoney2(parsedTendered - paidTotal)
      : null;

  const isInsufficientCash = changeAmount !== null && changeAmount < -1e-6;
  const formatInSelectedCurrency = (amount: number): string =>
    paymentCurrency === 'BOB'
      ? formatBobCurrency(amount)
      : formatUsdSmart(amount, settings);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof fieldErrors = {};

    if (!isCasualCustomer) {
      if (customerName.trim().length < 2) {
        nextErrors.customerName =
          'Ingresa el nombre o selecciona Comprador casual';
      }
      if (customerPhone.trim().length < 5) {
        nextErrors.customerPhone =
          'Ingresa el teléfono o selecciona Comprador casual';
      }
    }

    if (paymentCurrency === 'BOB') {
      if (
        exchangeRateInput.trim() === '' ||
        !Number.isFinite(parsedRate) ||
        parsedRate <= 0
      ) {
        nextErrors.exchangeRate = 'Ingresa un tipo de cambio mayor a 0';
      } else if (!hasAtMostTwoDecimals(parsedRate)) {
        nextErrors.exchangeRate = 'Máximo 2 decimales en el tipo de cambio';
      }
    }

    if (!isTenderedValid) {
      nextErrors.amountTendered =
        'Ingresa el monto recibido (máximo 2 decimales)';
    } else if (paidTotal !== null && parsedTendered + 1e-6 < paidTotal) {
      nextErrors.amountTendered =
        'El monto recibido debe cubrir el total de la venta';
    }

    const schemaCheck = createSaleSchema.safeParse({
      idempotencyKey,
      isCasualCustomer,
      customerName: isCasualCustomer ? null : customerName.trim(),
      customerPhone: isCasualCustomer ? null : customerPhone.trim(),
      paymentMethod,
      paymentCurrency,
      exchangeRate: paymentCurrency === 'BOB' && isRateValid ? parsedRate : null,
      amountTendered: isTenderedValid ? roundMoney2(parsedTendered) : -1,
      items: cart.map((item) => ({
        jewelId: item.jewel.id,
        quantity: item.quantity,
        unitDiscount: item.unitDiscount,
      })),
    });

    if (
      discountErrorsByJewel.size > 0 ||
      Object.keys(nextErrors).length > 0 ||
      !schemaCheck.success
    ) {
      if (!schemaCheck.success) {
        for (const issue of schemaCheck.error.issues) {
          const key = issue.path[0];
          if (key === 'customerName' && !nextErrors.customerName) {
            nextErrors.customerName = issue.message;
          }
          if (key === 'customerPhone' && !nextErrors.customerPhone) {
            nextErrors.customerPhone = issue.message;
          }
          if (key === 'exchangeRate' && !nextErrors.exchangeRate) {
            nextErrors.exchangeRate = issue.message;
          }
          if (key === 'amountTendered' && !nextErrors.amountTendered) {
            nextErrors.amountTendered = issue.message;
          }
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    void onCheckout();
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col rounded-2xl border border-border bg-card shadow-subtle"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold text-foreground">
            Ticket de Venta
          </h2>
          <Badge tone="gold" className="tabular-nums">
            {cart.reduce((sum, item) => sum + item.quantity, 0)}
          </Badge>
        </div>
        {cart.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[48px] md:min-h-[48px] px-3"
            onClick={() => {
              setFieldErrors({});
              onClearCart();
            }}
          >
            Vaciar
          </Button>
        ) : null}
      </div>

      <div className="space-y-4 p-4">
        {errorMsg ? (
          <Alert tone="error" title="No se pudo completar el cobro">
            <div className="space-y-2">
              <p>{errorMsg}</p>
              {stockConflictError ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void onRefreshCatalog()}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Actualizar stock actual
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        {cart.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-6 text-center">
            <ShoppingBag
              className="mx-auto mb-2 h-7 w-7 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              Tu ticket está vacío
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Selecciona una o más joyas del catálogo para iniciar la venta.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5" aria-label="Piezas en el ticket">
            {cart.map((item) => {
              const netUnit = roundMoney2(
                item.jewel.salePrice - item.unitDiscount,
              );
              const lineTotal = roundMoney2(netUnit * item.quantity);
              const discountId = `pos-discount-${item.jewel.id}`;
              const discountErr = discountErrorsByJewel.get(item.jewel.id);

              return (
                <li
                  key={item.jewel.id}
                  className="space-y-2.5 rounded-xl border border-border bg-surface-subtle p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {item.jewel.name}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {item.jewel.sku} · Disp: {item.jewel.stock}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Quitar ${item.jewel.name} del ticket`}
                      onClick={() => onRemoveItem(item.jewel.id)}
                      className="min-h-[48px] min-w-[48px] md:min-h-[48px] md:min-w-[48px] text-destructive hover:bg-destructive-surface hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-end">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="min-h-[48px] min-w-[48px] md:min-h-[48px] md:min-w-[48px]"
                        aria-label={`Disminuir cantidad de ${item.jewel.name}`}
                        onClick={() =>
                          onUpdateQuantity(item.jewel.id, item.quantity - 1)
                        }
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <span className="min-w-[2.25rem] text-center text-sm font-semibold text-foreground tabular-nums">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="min-h-[48px] min-w-[48px] md:min-h-[48px] md:min-w-[48px]"
                        disabled={item.quantity >= item.jewel.stock}
                        aria-label={`Aumentar cantidad de ${item.jewel.name}`}
                        onClick={() =>
                          onUpdateQuantity(item.jewel.id, item.quantity + 1)
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor={discountId}
                        className="text-xs text-muted-foreground"
                      >
                        Descuento ({settings.currencySymbol}/u)
                      </Label>
                      <Input
                        id={discountId}
                        type="text"
                        inputMode="decimal"
                        value={item.unitDiscountInput}
                        placeholder="0.00"
                        onChange={(e) =>
                          onUpdateDiscount(item.jewel.id, e.target.value)
                        }
                        aria-invalid={Boolean(discountErr)}
                        aria-describedby={
                          discountErr ? `${discountId}-error` : undefined
                        }
                        className="tabular-nums"
                      />
                    </div>
                  </div>
                  {discountErr ? (
                    <p
                      id={`${discountId}-error`}
                      className="text-xs text-destructive"
                    >
                      {discountErr}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between border-t border-border pt-2 text-xs tabular-nums">
                    <div className="text-muted-foreground">
                      <span>Unitario: </span>
                      <strong className="text-foreground">
                        {formatUsdSmart(netUnit, settings)}
                      </strong>
                      {item.unitDiscount > 0 ? (
                        <span className="ml-1.5 line-through">
                          {formatUsdSmart(item.jewel.salePrice, settings)}
                        </span>
                      ) : null}
                    </div>
                    <span className="text-sm font-bold text-foreground">
                      {formatUsdSmart(lineTotal, settings)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Datos del cliente */}
        <div className="space-y-3 rounded-xl border border-border bg-surface-subtle p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Cliente
            </span>
            <button
              type="button"
              onClick={() => {
                setFieldErrors((prev) => ({
                  ...prev,
                  customerName: undefined,
                  customerPhone: undefined,
                }));
                onToggleCasualCustomer();
              }}
              aria-pressed={isCasualCustomer}
              className={cn(
                'inline-flex min-h-[48px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                isCasualCustomer
                  ? 'border-brand-gold bg-accent-surface text-accent-foreground'
                  : 'border-border bg-card text-foreground hover:bg-background',
              )}
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Comprador casual
            </button>
          </div>

          {isCasualCustomer ? (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2
                className="h-3.5 w-3.5 text-success shrink-0"
                aria-hidden="true"
              />
              Se registrará como{' '}
              <strong className="text-foreground">Comprador casual</strong> sin
              exigir teléfono.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pos-customer-name">Nombre del cliente</Label>
                <Input
                  id="pos-customer-name"
                  required
                  placeholder="Ej. María Rojas"
                  value={customerName}
                  onChange={(e) => {
                    onCustomerNameChange(e.target.value);
                    setFieldErrors((prev) => ({
                      ...prev,
                      customerName: undefined,
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.customerName)}
                  aria-describedby={
                    fieldErrors.customerName
                      ? 'pos-customer-name-error'
                      : undefined
                  }
                />
                {fieldErrors.customerName ? (
                  <p
                    id="pos-customer-name-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.customerName}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="pos-customer-phone">Teléfono</Label>
                <Input
                  id="pos-customer-phone"
                  type="tel"
                  required
                  placeholder="Ej. 70001234"
                  value={customerPhone}
                  onChange={(e) => {
                    onCustomerPhoneChange(e.target.value);
                    setFieldErrors((prev) => ({
                      ...prev,
                      customerPhone: undefined,
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.customerPhone)}
                  aria-describedby={
                    fieldErrors.customerPhone
                      ? 'pos-customer-phone-error'
                      : undefined
                  }
                />
                {fieldErrors.customerPhone ? (
                  <p
                    id="pos-customer-phone-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.customerPhone}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Método de pago y Moneda */}
        <div className="space-y-3 rounded-xl border border-border bg-surface-subtle p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Cobro en caja
            </span>
            <div
              role="group"
              aria-label="Método de pago"
              className="flex flex-wrap items-center gap-1.5"
            >
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => onPaymentMethodChange(method)}
                  aria-pressed={paymentMethod === method}
                  className={cn(
                    'inline-flex min-h-[48px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                    paymentMethod === method
                      ? 'border-brand-gold bg-accent-surface text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground',
                  )}
                >
                  <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
                  {PAYMENT_METHOD_LABELS[method]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Moneda que entrega el cliente
            </span>
            <div
              role="group"
              aria-label="Moneda de pago"
              className="grid grid-cols-2 gap-2"
            >
              {PAYMENT_CURRENCIES.map((currency) => {
                const isSelected = paymentCurrency === currency;
                const label =
                  currency === 'USD'
                    ? `${settings.currencySymbol} (${settings.currencyCode})`
                    : 'Bs (Bolivianos)';
                return (
                  <button
                    key={currency}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setFieldErrors((prev) => ({
                        ...prev,
                        exchangeRate: undefined,
                        amountTendered: undefined,
                      }));
                      onPaymentCurrencyChange(currency);
                    }}
                    className={cn(
                      'inline-flex min-h-[48px] items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                      isSelected
                        ? 'border-brand-gold bg-accent-surface text-accent-foreground'
                        : 'border-border bg-card text-foreground hover:bg-background',
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {paymentCurrency === 'BOB' ? (
            <div className="space-y-2">
              <Label htmlFor="pos-exchange-rate">
                Tipo de cambio del día (Bs por {settings.currencySymbol}1)
              </Label>
              <Input
                id="pos-exchange-rate"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="Ej. 6.96"
                value={exchangeRateInput}
                onChange={(e) => {
                  onExchangeRateChange(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    exchangeRate: undefined,
                  }));
                }}
                aria-invalid={Boolean(fieldErrors.exchangeRate)}
                aria-describedby={
                  fieldErrors.exchangeRate ? 'pos-rate-error' : undefined
                }
                className="tabular-nums"
              />
              {parallelQuote ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onExchangeRateChange(
                        formatExchangeRateValue(parallelQuote.average),
                      );
                      setFieldErrors((prev) => ({
                        ...prev,
                        exchangeRate: undefined,
                      }));
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-brand-gold/45 bg-accent-surface px-3.5 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background tabular-nums"
                  >
                    <TrendingUp
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden="true"
                    />
                    Usar TC paralelo (
                    {formatExchangeRateValue(parallelQuote.average)})
                    {parallelRate?.stale ? ' · Respaldo' : ''}
                  </button>
                  {formatExchangeRateValue(parallelQuote.sell) !==
                  formatExchangeRateValue(parallelQuote.average) ? (
                    <button
                      type="button"
                      onClick={() => {
                        onExchangeRateChange(
                          formatExchangeRateValue(parallelQuote.sell),
                        );
                        setFieldErrors((prev) => ({
                          ...prev,
                          exchangeRate: undefined,
                        }));
                      }}
                      className="inline-flex min-h-[48px] items-center rounded-full border border-border bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand-gold/50 hover:bg-accent-surface hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background tabular-nums"
                    >
                      Venta ({formatExchangeRateValue(parallelQuote.sell)})
                    </button>
                  ) : null}
                </div>
              ) : null}
              {fieldErrors.exchangeRate ? (
                <p id="pos-rate-error" className="text-xs text-destructive">
                  {fieldErrors.exchangeRate}
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Totales */}
          <div className="space-y-1.5 rounded-2xl border border-border/80 bg-surface-subtle/60 p-3.5 text-sm tabular-nums">
            {discountTotalUsd > 0 ? (
              <>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Subtotal catálogo ({settings.currencyCode})</span>
                  <span>{formatUsdSmart(subtotalUsd, settings)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-success">
                  <span>Descuento aplicado</span>
                  <span>-{formatUsdSmart(discountTotalUsd, settings)}</span>
                </div>
              </>
            ) : null}
            <div className="flex items-center justify-between font-medium text-foreground">
              <span>Total oficial ({settings.currencyCode})</span>
              <span className="font-display text-lg font-medium">{formatUsdSmart(totalUsd, settings)}</span>
            </div>
            {paymentCurrency === 'BOB' ? (
              <div className="flex items-center justify-between border-t border-border/80 pt-1.5 text-base font-semibold text-primary">
                <span>Total a cobrar (Bs)</span>
                <span className="font-display text-xl font-medium">
                  {paidTotal !== null ? formatBobCurrency(paidTotal) : '—'}
                </span>
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="pos-amount-tendered">
                Monto recibido (
                {paymentCurrency === 'BOB' ? 'Bs' : settings.currencySymbol})
              </Label>
              {paidTotal !== null && paidTotal > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setFieldErrors((prev) => ({
                      ...prev,
                      amountTendered: undefined,
                    }));
                    onAmountTenderedChange(
                      paymentCurrency === 'BOB'
                        ? paidTotal.toFixed(2)
                        : String(paidTotal),
                    );
                  }}
                  className="inline-flex min-h-[48px] items-center rounded-full px-3 text-xs font-medium text-primary hover:bg-accent-surface/50 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                >
                  Monto exacto
                </button>
              ) : null}
            </div>
            <Input
              id="pos-amount-tendered"
              type="number"
              step="0.01"
              min="0"
              required
              placeholder={paymentCurrency === 'BOB' ? '0.00' : '0'}
              value={amountTenderedInput}
              onChange={(e) => {
                onAmountTenderedChange(e.target.value);
                setFieldErrors((prev) => ({
                  ...prev,
                  amountTendered: undefined,
                }));
              }}
              aria-invalid={Boolean(
                fieldErrors.amountTendered || isInsufficientCash,
              )}
              aria-describedby={
                fieldErrors.amountTendered ? 'pos-tendered-error' : undefined
              }
              className="tabular-nums"
            />
            {fieldErrors.amountTendered ? (
              <p id="pos-tendered-error" className="text-xs text-destructive">
                {fieldErrors.amountTendered}
              </p>
            ) : null}
          </div>

          <div
            aria-live="polite"
            className={cn(
              'flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-semibold tabular-nums',
              isInsufficientCash
                ? 'border-destructive/40 bg-destructive-surface text-destructive'
                : changeAmount !== null
                  ? 'border-success/40 bg-success-surface text-success'
                  : 'border-border bg-card text-muted-foreground',
            )}
          >
            <span>
              {isInsufficientCash ? 'Saldo faltante' : 'Vuelto al cliente'}
            </span>
            <span>
              {changeAmount !== null
                ? formatInSelectedCurrency(Math.abs(changeAmount))
                : '—'}
            </span>
          </div>
        </div>

        <Button
          type="submit"
          variant="goldShine"
          size="lg"
          className="w-full h-12 text-base font-semibold"
          disabled={
            cart.length === 0 ||
            isInsufficientCash ||
            discountErrorsByJewel.size > 0
          }
          isLoading={submitting}
        >
          Confirmar Venta
        </Button>
      </div>
    </form>
  );
}
