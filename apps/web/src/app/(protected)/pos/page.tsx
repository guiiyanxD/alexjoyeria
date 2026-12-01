'use client';

import {
  hasAtMostTwoDecimals,
  roundMoney2,
  type CategoryDto,
  type JewelDto,
  type MaterialDto,
  type PaymentCurrency,
  type PaymentMethod,
  type SaleDto,
} from '@alex-joyeria/shared-schemas';
import { History, Plus, Search, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { JewelImage } from '@/components/features/inventory/jewel-image';
import {
  PosTicketPanel,
  type PosCartItem,
} from '@/components/features/pos/pos-ticket-panel';
import { SaleReceiptDialog } from '@/components/features/pos/sale-receipt-dialog';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import {
  cn,
  formatUsdSmart,
  formatWeightGrams,
  getStockBadgeInfo,
} from '@/lib/utils';

function createIdempotencyUuid(): string {
  return crypto.randomUUID();
}

export default function PosPage() {
  const { operationalSettings } = useAuth();

  const [jewels, setJewels] = useState<JewelDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [materials, setMaterials] = useState<MaterialDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [mobileTab, setMobileTab] = useState<'catalog' | 'ticket'>('catalog');

  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyUuid(),
  );
  const [isCasualCustomer, setIsCasualCustomer] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [paymentCurrency, setPaymentCurrency] =
    useState<PaymentCurrency>('USD');
  const [exchangeRateInput, setExchangeRateInput] = useState('');
  const [amountTenderedInput, setAmountTenderedInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [stockConflictError, setStockConflictError] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleDto | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setCatalogError(null);
    try {
      const [jewelsRes, catRes, matRes] = await Promise.all([
        apiRequest<JewelDto[]>('/jewels?limit=100&sortBy=name_asc'),
        apiRequest<CategoryDto[]>(
          '/catalog-config/categories?activeOnly=true',
        ),
        apiRequest<MaterialDto[]>(
          '/catalog-config/materials?activeOnly=true',
        ),
      ]);
      setJewels(jewelsRes.data);
      setCategories(catRes.data);
      setMaterials(matRes.data);

      // Sync existing cart item stocks/prices after refresh
      const freshById = new Map(jewelsRes.data.map((j) => [j.id, j] as const));
      setCart((prev) =>
        prev
          .map((item) => {
            const latest = freshById.get(item.jewel.id);
            if (!latest || latest.stock <= 0) {
              return null;
            }
            const nextDiscount = Math.min(item.unitDiscount, latest.salePrice);
            return {
              ...item,
              jewel: latest,
              quantity: Math.min(item.quantity, latest.stock),
              unitDiscount: nextDiscount,
              unitDiscountInput:
                nextDiscount !== item.unitDiscount
                  ? nextDiscount === 0
                    ? ''
                    : String(nextDiscount)
                  : item.unitDiscountInput,
            };
          })
          .filter((item): item is PosCartItem => item !== null),
      );
    } catch (error) {
      setCatalogError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible cargar el catálogo del POS',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const filteredJewels = useMemo(() => {
    const query = search.trim().toLowerCase();
    return jewels.filter((jewel) => {
      if (categoryId && jewel.category.id !== categoryId) return false;
      if (materialId && jewel.material.id !== materialId) return false;
      if (!query) return true;
      return (
        jewel.name.toLowerCase().includes(query) ||
        jewel.sku.toLowerCase().includes(query)
      );
    });
  }, [jewels, search, categoryId, materialId]);

  const cartMap = useMemo(
    () => new Map(cart.map((item) => [item.jewel.id, item] as const)),
    [cart],
  );

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartTotalUsd = useMemo(
    () =>
      roundMoney2(
        cart.reduce(
          (sum, item) =>
            sum + (item.jewel.salePrice - item.unitDiscount) * item.quantity,
          0,
        ),
      ),
    [cart],
  );

  const rotateDraftKey = useCallback(() => {
    setIdempotencyKey(createIdempotencyUuid());
    setCheckoutError(null);
    setStockConflictError(false);
  }, []);

  const addToCart = useCallback(
    (jewel: JewelDto) => {
      if (jewel.stock <= 0) return;
      rotateDraftKey();
      setCart((prev) => {
        const existing = prev.find((item) => item.jewel.id === jewel.id);
        if (!existing) {
          return [
            ...prev,
            { jewel, quantity: 1, unitDiscount: 0, unitDiscountInput: '' },
          ];
        }
        if (existing.quantity >= jewel.stock) {
          return prev;
        }
        return prev.map((item) =>
          item.jewel.id === jewel.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      });
    },
    [rotateDraftKey],
  );

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const query = search.trim().toLowerCase();
    if (!query) return;
    const exactSkuMatch = filteredJewels.find(
      (j) => j.sku.toLowerCase() === query && j.stock > 0,
    );
    if (exactSkuMatch) {
      addToCart(exactSkuMatch);
      setSearch('');
      return;
    }
    if (filteredJewels.length === 1 && filteredJewels[0]!.stock > 0) {
      addToCart(filteredJewels[0]!);
      setSearch('');
    }
  };

  const handleUpdateQuantity = (jewelId: string, nextQty: number) => {
    rotateDraftKey();
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.jewel.id !== jewelId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.jewel.id === jewelId
          ? { ...item, quantity: Math.min(nextQty, item.jewel.stock) }
          : item,
      ),
    );
  };

  const handleUpdateDiscount = (jewelId: string, rawInput: string) => {
    rotateDraftKey();
    const normalized = rawInput.trim().replace(',', '.');
    const parsed = Number(normalized);

    setCart((prev) =>
      prev.map((item) => {
        if (item.jewel.id !== jewelId) {
          return item;
        }
        let nextDiscount = item.unitDiscount;
        if (normalized === '') {
          nextDiscount = 0;
        } else if (
          Number.isFinite(parsed) &&
          parsed >= 0 &&
          parsed <= item.jewel.salePrice + 1e-6 &&
          hasAtMostTwoDecimals(parsed)
        ) {
          nextDiscount = roundMoney2(parsed);
        }
        return {
          ...item,
          unitDiscountInput: rawInput,
          unitDiscount: nextDiscount,
        };
      }),
    );
  };

  const handleRemoveItem = (jewelId: string) => {
    rotateDraftKey();
    setCart((prev) => prev.filter((item) => item.jewel.id !== jewelId));
  };

  const resetSaleForm = useCallback(() => {
    setCart([]);
    setIsCasualCustomer(false);
    setCustomerName('');
    setCustomerPhone('');
    setPaymentMethod('CASH');
    setPaymentCurrency('USD');
    setExchangeRateInput('');
    setAmountTenderedInput('');
    setCheckoutError(null);
    setStockConflictError(false);
    setIdempotencyKey(createIdempotencyUuid());
    setMobileTab('catalog');
  }, []);

  const handleCheckout = async () => {
    setCheckoutError(null);
    setStockConflictError(false);
    setSubmitting(true);

    try {
      const res = await apiRequest<SaleDto>('/sales', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          isCasualCustomer,
          customerName: isCasualCustomer ? null : customerName.trim(),
          customerPhone: isCasualCustomer ? null : customerPhone.trim(),
          paymentMethod,
          paymentCurrency,
          exchangeRate:
            paymentCurrency === 'BOB' ? Number(exchangeRateInput) : null,
          amountTendered: roundMoney2(Number(amountTenderedInput)),
          items: cart.map((item) => ({
            jewelId: item.jewel.id,
            quantity: item.quantity,
            unitDiscount: item.unitDiscount,
          })),
        }),
      });

      setCompletedSale(res.data);
      resetSaleForm();
      await loadCatalog();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setCheckoutError(error.message);
        const isConflict =
          error.status === 409 ||
          error.code === 'INSUFFICIENT_STOCK' ||
          error.code === 'JEWEL_NOT_FOUND';
        setStockConflictError(isConflict);
        if (isConflict) {
          await loadCatalog();
        }
      } else {
        setCheckoutError('Error de conexión al procesar la venta');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-0">
      {/* Cabecera */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
            Punto de Venta
          </h1>
          <p className="text-sm text-muted-foreground">
            Cobro en efectivo ({operationalSettings.currencyCode} / Bs) con
            reserva atómica ACID anti-doble venta.
          </p>
        </div>
        <Link
          href="/pos/sales"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground shadow-subtle transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
        >
          <History className="h-4 w-4 text-primary" aria-hidden="true" />
          Historial de ventas
        </Link>
      </div>

      {/* Selector Catálogo vs Ticket en móvil y tablet (< lg) */}
      <div
        role="tablist"
        aria-label="Cambiar entre catálogo y ticket de venta"
        className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface-subtle p-1.5 lg:hidden"
      >
        <button
          id="pos-tab-catalog"
          type="button"
          role="tab"
          aria-selected={mobileTab === 'catalog'}
          aria-controls="pos-panel-catalog"
          onClick={() => setMobileTab('catalog')}
          className={cn(
            'min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
            mobileTab === 'catalog'
              ? 'bg-card text-foreground shadow-subtle'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Catálogo ({filteredJewels.length})
        </button>
        <button
          id="pos-tab-ticket"
          type="button"
          role="tab"
          aria-selected={mobileTab === 'ticket'}
          aria-controls="pos-panel-ticket"
          onClick={() => setMobileTab('ticket')}
          className={cn(
            'min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold tabular-nums',
            mobileTab === 'ticket'
              ? 'bg-card text-foreground shadow-subtle'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Ticket ({cartItemCount})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Columna izquierda: Búsqueda y catálogo */}
        <section
          id="pos-panel-catalog"
          role="tabpanel"
          aria-labelledby="pos-tab-catalog"
          className={cn(
            'space-y-4 lg:col-span-7',
            mobileTab !== 'catalog' && 'hidden lg:block',
          )}
        >
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3.5 shadow-subtle sm:grid-cols-4"
          >
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar SKU o joya (Enter agrega)..."
                aria-label="Buscar joya por SKU o nombre"
                className="pl-9"
              />
            </div>

            <Select
              aria-label="Filtrar por categoría"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filtrar por material"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
            >
              <option value="">Todos los materiales</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </form>

          {catalogError ? (
            <Alert tone="error" title="Error al cargar el catálogo">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{catalogError}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void loadCatalog()}
                >
                  Reintentar
                </Button>
              </div>
            </Alert>
          ) : null}

          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-48 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredJewels.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No hay joyas que coincidan con tu búsqueda
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Ajusta el SKU, nombre o filtros para continuar.
              </p>
              {search || categoryId || materialId ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    setSearch('');
                    setCategoryId('');
                    setMaterialId('');
                  }}
                >
                  Limpiar filtros
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredJewels.map((jewel) => {
                const inCartQty = cartMap.get(jewel.id)?.quantity ?? 0;
                const stockBadge = getStockBadgeInfo(jewel.stockStatus);
                const maxReached = jewel.stock <= 0 || inCartQty >= jewel.stock;

                return (
                  <article
                    key={jewel.id}
                    className={cn(
                      'flex h-full flex-col justify-between overflow-hidden rounded-2xl border bg-card shadow-subtle transition-all hover:shadow-elevated',
                      inCartQty > 0
                        ? 'border-brand-gold ring-1 ring-brand-gold/30'
                        : 'border-border',
                      jewel.stock <= 0 && 'opacity-70',
                    )}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                      <JewelImage
                        imagePath={jewel.imagePath}
                        alt={jewel.name}
                        className="h-full w-full object-cover"
                        compactBadgeFrame
                        fallbackLabel="Sin fotografía"
                      />
                      <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                        <Badge tone={stockBadge.tone} className="tabular-nums">
                          {jewel.stock > 0
                            ? `Stock: ${jewel.stock}`
                            : 'Agotado'}
                        </Badge>
                        {inCartQty > 0 ? (
                          <Badge tone="gold" className="tabular-nums">
                            En ticket: {inCartQty}
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                      <div>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {jewel.sku} · {jewel.material.name} ·{' '}
                          {formatWeightGrams(jewel.weightGrams)}
                        </p>
                        <h3 className="mt-0.5 line-clamp-1 text-sm font-semibold text-foreground">
                          {jewel.name}
                        </h3>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-display text-base font-medium text-foreground tabular-nums">
                          {formatUsdSmart(jewel.salePrice, operationalSettings)}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={inCartQty > 0 ? 'outlineGold' : 'primary'}
                          className="min-h-[48px] md:min-h-[48px] rounded-full px-4"
                          disabled={maxReached}
                          onClick={() => addToCart(jewel)}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          {jewel.stock <= 0
                            ? 'Sin stock'
                            : inCartQty >= jewel.stock
                              ? 'Tope stock'
                              : 'Agregar'}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Columna derecha: Ticket y Cobro */}
        <section
          id="pos-panel-ticket"
          role="tabpanel"
          aria-labelledby="pos-tab-ticket"
          className={cn(
            'lg:col-span-5 lg:sticky lg:top-6',
            mobileTab !== 'ticket' && 'hidden lg:block',
          )}
        >
          <PosTicketPanel
            cart={cart}
            settings={operationalSettings}
            idempotencyKey={idempotencyKey}
            isCasualCustomer={isCasualCustomer}
            customerName={customerName}
            customerPhone={customerPhone}
            paymentMethod={paymentMethod}
            paymentCurrency={paymentCurrency}
            exchangeRateInput={exchangeRateInput}
            amountTenderedInput={amountTenderedInput}
            submitting={submitting}
            errorMsg={checkoutError}
            stockConflictError={stockConflictError}
            onUpdateQuantity={handleUpdateQuantity}
            onUpdateDiscount={handleUpdateDiscount}
            onRemoveItem={handleRemoveItem}
            onClearCart={resetSaleForm}
            onToggleCasualCustomer={() => {
              rotateDraftKey();
              setIsCasualCustomer((prev) => !prev);
            }}
            onCustomerNameChange={(val) => {
              rotateDraftKey();
              setCustomerName(val);
            }}
            onCustomerPhoneChange={(val) => {
              rotateDraftKey();
              setCustomerPhone(val);
            }}
            onPaymentMethodChange={(m) => {
              rotateDraftKey();
              setPaymentMethod(m);
            }}
            onPaymentCurrencyChange={(c) => {
              rotateDraftKey();
              setPaymentCurrency(c);
              setAmountTenderedInput('');
            }}
            onExchangeRateChange={(val) => {
              rotateDraftKey();
              setExchangeRateInput(val);
            }}
            onAmountTenderedChange={(val) => {
              rotateDraftKey();
              setAmountTenderedInput(val);
            }}
            onRefreshCatalog={loadCatalog}
            onCheckout={handleCheckout}
          />
        </section>
      </div>

      {/* Barra fija inferior en móvil/tablet al navegar catálogo con ítems en el ticket */}
      {mobileTab === 'catalog' && cartItemCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 shadow-elevated backdrop-blur-sm lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="tabular-nums">
              <p className="text-xs text-muted-foreground">
                {cartItemCount} {cartItemCount === 1 ? 'pieza' : 'piezas'} en ticket
              </p>
              <p className="text-sm font-bold text-foreground">
                Total: {formatUsdSmart(cartTotalUsd, operationalSettings)}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setMobileTab('ticket')}
              className="min-h-[44px]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Ir a cobrar
            </Button>
          </div>
        </div>
      ) : null}

      <SaleReceiptDialog
        sale={completedSale}
        settings={operationalSettings}
        onClose={() => setCompletedSale(null)}
        actionLabel="Nueva venta"
      />
    </div>
  );
}
