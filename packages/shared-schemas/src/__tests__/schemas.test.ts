import { describe, expect, it } from 'vitest';
import {
  adjustStockSchema,
  adminUpdateJewelSchema,
  buildWhatsappReservationUrl,
  bulkPublishJewelsSchema,
  calculateMarginPercent,
  calculateProfit,
  calculateSuggestedSalePrice,
  changeOwnPasswordSchema,
  computeStockStatus,
  createJewelSchema,
  createSaleSchema,
  createStaffSchema,
  DEFAULT_WHATSAPP_RESERVATION_TEMPLATE,
  exchangeRateSchema,
  formatCurrencyDisplay,
  formatExchangeRateValue,
  formatWhatsappPhoneDisplay,
  JEWEL_SORT_OPTIONS,
  jewelQuerySchema,
  loginSchema,
  MAX_AVATAR_IMAGE_BYTES,
  MAX_AVATAR_IMAGE_MB,
  MAX_JEWEL_IMAGE_BYTES,
  MAX_JEWEL_IMAGE_MB,
  normalizeWhatsappPhone,
  parallelExchangeRateDtoSchema,
  parallelExchangeRateQuerySchema,
  publicJewelShowcaseDtoSchema,
  publicShowcaseConfigDtoSchema,
  publicShowcaseQuerySchema,
  renderWhatsappReservationMessage,
  roundMoney2,
  saleQuerySchema,
  sellerUpdateJewelSchema,
  togglePublishJewelSchema,
  voidSaleSchema,
  updateFinancialSettingsSchema,
  updateOperationalSettingsSchema,
  updateOwnPersonalInfoSchema,
  updateOwnProfileSchema,
  updateStoreSettingsSchema,
  updateWhatsappSettingsSchema,
  wavesoftUpstreamResponseSchema,
} from '../index.js';

const SAMPLE_UUID = '01936b8e-7c3a-7000-8000-000000000001';
const SAMPLE_UUID_2 = '01936b8e-7c3a-7000-8000-000000000002';

describe('Auth & Staff Contracts', () => {
  it('normalizes login email to lowercase and trims whitespace', () => {
    const parsed = loginSchema.parse({
      email: '  Admin@AlexJoyeria.com ',
      password: 'SecretPassword1',
    });
    expect(parsed.email).toBe('admin@alexjoyeria.com');
  });

  it('rejects weak initial password when creating staff', () => {
    const result = createStaffSchema.safeParse({
      email: 'vendedor@alexjoyeria.com',
      fullName: 'Lucía Pérez',
      role: 'SELLER',
      initialPassword: 'onlyletters',
    });
    expect(result.success).toBe(false);
  });

  it('rejects immutable email, role or isActive tampering in updateOwnProfileSchema', () => {
    const emailAttempt = updateOwnProfileSchema.safeParse({
      fullName: 'Carlos Ruiz',
      email: 'otro@alexjoyeria.com',
    });
    const roleAttempt = updateOwnProfileSchema.safeParse({
      fullName: 'Carlos Ruiz',
      role: 'ADMIN',
    });
    const activeAttempt = updateOwnProfileSchema.safeParse({
      fullName: 'Carlos Ruiz',
      isActive: true,
    });

    expect(emailAttempt.success).toBe(false);
    expect(roleAttempt.success).toBe(false);
    expect(activeAttempt.success).toBe(false);
  });

  it('validates profile password change consistency', () => {
    const mismatch = updateOwnProfileSchema.safeParse({
      fullName: 'Carlos Ruiz',
      currentPassword: 'OldPassword1',
      newPassword: 'NewPassword2',
      confirmPassword: 'DifferentPassword2',
    });
    expect(mismatch.success).toBe(false);

    const valid = updateOwnProfileSchema.safeParse({
      fullName: 'Carlos Ruiz',
      phone: '+591 70000000',
      currentPassword: 'OldPassword1',
      newPassword: 'NewPassword2',
      confirmPassword: 'NewPassword2',
    });
    expect(valid.success).toBe(true);

    expect(updateOwnProfileSchema.safeParse({}).success).toBe(false);
    expect(
      updateOwnProfileSchema.safeParse({
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword2',
        confirmPassword: 'NewPassword2',
      }).success,
    ).toBe(true);
    expect(
      updateOwnPersonalInfoSchema.safeParse({
        fullName: 'Lucía Gómez',
        phone: null,
      }).success,
    ).toBe(true);
    expect(
      changeOwnPasswordSchema.safeParse({
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword2',
        confirmPassword: 'NewPassword2',
      }).success,
    ).toBe(true);
  });
});

describe('Inventory, Blind-Cost RBAC & Financial Helpers', () => {
  it('validates createJewelSchema and transforms empty SKU to undefined', () => {
    const parsed = createJewelSchema.parse({
      sku: '',
      name: 'Anillo Solitario Oro 18K',
      categoryId: SAMPLE_UUID,
      materialId: SAMPLE_UUID_2,
      weightGrams: 4.5,
      arrivalPrice: 300,
      salePrice: 450,
      initialStock: 2,
    });
    expect(parsed.sku).toBeUndefined();
    expect(parsed.weightGrams).toBe(4.5);
  });

  it('rejects financial fields or SKU modification in sellerUpdateJewelSchema', () => {
    const priceAttempt = sellerUpdateJewelSchema.safeParse({
      name: 'Nombre actualizado',
      salePrice: 999,
    });
    const costAttempt = sellerUpdateJewelSchema.safeParse({
      arrivalPrice: 100,
    });
    const skuAttempt = sellerUpdateJewelSchema.safeParse({
      sku: 'JOY-9999',
    });

    expect(priceAttempt.success).toBe(false);
    expect(costAttempt.success).toBe(false);
    expect(skuAttempt.success).toBe(false);

    const validSellerEdit = sellerUpdateJewelSchema.safeParse({
      name: 'Anillo Clásico Renovado',
      weightGrams: 4.75,
    });
    expect(validSellerEdit.success).toBe(true);
  });

  it('allows ADMIN to update arrivalPrice and salePrice', () => {
    const validAdminEdit = adminUpdateJewelSchema.safeParse({
      arrivalPrice: 320,
      salePrice: 500,
    });
    expect(validAdminEdit.success).toBe(true);
  });

  it('enforces signed delta direction in adjustStockSchema', () => {
    expect(
      adjustStockSchema.safeParse({
        type: 'RESTOCK',
        quantityDelta: -2,
        reason: 'Error',
      }).success,
    ).toBe(false);

    expect(
      adjustStockSchema.safeParse({
        type: 'ADJUSTMENT_OUT',
        quantityDelta: 2,
        reason: 'Error',
      }).success,
    ).toBe(false);

    expect(
      adjustStockSchema.safeParse({
        type: 'CORRECTION',
        quantityDelta: -1,
        reason: 'Conteo físico en vitrina',
      }).success,
    ).toBe(true);
  });

  it('computes profit, suggested sale price, margin and zero-decimal USD formatting', () => {
    expect(calculateSuggestedSalePrice(300, 150)).toBe(450);
    expect(calculateProfit(450.5, 300.25)).toBe(150.25);
    expect(calculateMarginPercent(500, 350)).toBe(30);
    expect(calculateMarginPercent(0, 100)).toBe(0);
    expect(formatCurrencyDisplay(1250.4, '$', 0)).toBe('$1,250');
    expect(computeStockStatus(0, 3)).toBe('OUT_OF_STOCK');
    expect(computeStockStatus(3, 3)).toBe('LOW_STOCK');
    expect(computeStockStatus(4, 3)).toBe('IN_STOCK');

    expect(jewelQuerySchema.parse({}).sortBy).toBe('newest');
    for (const option of JEWEL_SORT_OPTIONS) {
      expect(jewelQuerySchema.safeParse({ sortBy: option }).success).toBe(true);
    }
    expect(
      jewelQuerySchema.safeParse({ sortBy: 'invalid_sort' }).success,
    ).toBe(false);
  });

  it('validates store settings constraints including independent partial segments', () => {
    const validSettings = updateStoreSettingsSchema.safeParse({
      storeName: 'ALEX JOYERÍA',
      currencyCode: 'usd',
      currencySymbol: '$',
      displayDecimals: 0,
      defaultProfitAmount: 150,
      lowStockThreshold: 3,
    });
    expect(validSettings.success).toBe(true);
    if (validSettings.success) {
      expect(validSettings.data.currencyCode).toBe('USD');
    }

    expect(
      updateFinancialSettingsSchema.safeParse({
        currencyCode: 'eur',
        currencySymbol: '€',
        displayDecimals: 2,
        defaultProfitAmount: 200,
      }).success,
    ).toBe(true);

    expect(
      updateOperationalSettingsSchema.safeParse({
        storeName: 'ALEX JOYERÍA',
        lowStockThreshold: 5,
      }).success,
    ).toBe(true);

    expect(updateStoreSettingsSchema.safeParse({}).success).toBe(false);
    expect(
      updateStoreSettingsSchema.safeParse({ defaultProfitAmount: 180 }).success,
    ).toBe(true);
    expect(
      updateStoreSettingsSchema.safeParse({
        defaultProfitAmount: 180,
        unexpectedField: true,
      }).success,
    ).toBe(false);
    expect(
      updateFinancialSettingsSchema.safeParse({
        currencyCode: 'USD',
        currencySymbol: '$',
        displayDecimals: 0,
        defaultProfitAmount: 150,
        lowStockThreshold: 3,
      }).success,
    ).toBe(false);
    expect(
      updateOperationalSettingsSchema.safeParse({
        storeName: 'ALEX JOYERÍA',
        lowStockThreshold: 3,
        currencyCode: 'USD',
      }).success,
    ).toBe(false);
  });

  it('exposes consistent upload limits for avatars (5 MB) and jewels (15 MB)', () => {
    expect(MAX_AVATAR_IMAGE_MB).toBe(5);
    expect(MAX_AVATAR_IMAGE_BYTES).toBe(5 * 1024 * 1024);
    expect(MAX_JEWEL_IMAGE_MB).toBe(15);
    expect(MAX_JEWEL_IMAGE_BYTES).toBe(15 * 1024 * 1024);
  });

  it('validates POS sale contracts, 2-decimal BOB exchange rate, casual customer and duplicate lines', () => {
    expect(roundMoney2(10.125)).toBe(10.13);
    expect(exchangeRateSchema.safeParse(6.96).success).toBe(true);
    expect(exchangeRateSchema.safeParse(6.965).success).toBe(false);
    expect(exchangeRateSchema.safeParse(0).success).toBe(false);

    // Casual customer allowed without name/phone
    expect(
      createSaleSchema.safeParse({
        idempotencyKey: SAMPLE_UUID,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 450,
        items: [{ jewelId: SAMPLE_UUID_2, quantity: 1, unitDiscount: 0 }],
      }).success,
    ).toBe(true);

    // Non-casual customer requires name and phone
    expect(
      createSaleSchema.safeParse({
        idempotencyKey: SAMPLE_UUID,
        isCasualCustomer: false,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 450,
        items: [{ jewelId: SAMPLE_UUID_2, quantity: 1, unitDiscount: 0 }],
      }).success,
    ).toBe(false);

    // BOB requires exchangeRate with max 2 decimals
    expect(
      createSaleSchema.safeParse({
        idempotencyKey: SAMPLE_UUID,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'BOB',
        amountTendered: 3500,
        items: [{ jewelId: SAMPLE_UUID_2, quantity: 1, unitDiscount: 0 }],
      }).success,
    ).toBe(false);

    expect(
      createSaleSchema.safeParse({
        idempotencyKey: SAMPLE_UUID,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'BOB',
        exchangeRate: 6.96,
        amountTendered: 3500,
        items: [{ jewelId: SAMPLE_UUID_2, quantity: 1, unitDiscount: 20 }],
      }).success,
    ).toBe(true);

    // Duplicate jewel lines rejected
    expect(
      createSaleSchema.safeParse({
        idempotencyKey: SAMPLE_UUID,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 900,
        items: [
          { jewelId: SAMPLE_UUID_2, quantity: 1, unitDiscount: 0 },
          { jewelId: SAMPLE_UUID_2, quantity: 1, unitDiscount: 0 },
        ],
      }).success,
    ).toBe(false);

    expect(voidSaleSchema.safeParse({ reason: 'ok' }).success).toBe(false);
    expect(voidSaleSchema.safeParse({ reason: 'Error de digito' }).success).toBe(
      true,
    );
    expect(saleQuerySchema.parse({}).status).toBe('ALL');
  });

  it('validates public showcase query, bulk publish and publication lifecycle schemas', () => {
    // createJewelSchema defaults isPublished to true
    const parsedJewel = createJewelSchema.parse({
      name: 'Anillo de Diamante Solitario',
      categoryId: SAMPLE_UUID,
      materialId: SAMPLE_UUID_2,
      weightGrams: 4.5,
      arrivalPrice: 400,
      salePrice: 600,
      initialStock: 2,
    });
    expect(parsedJewel.isPublished).toBe(true);

    // bulkPublishJewelsSchema
    expect(
      bulkPublishJewelsSchema.safeParse({
        ids: [SAMPLE_UUID, SAMPLE_UUID_2],
        isPublished: false,
      }).success,
    ).toBe(true);

    expect(
      bulkPublishJewelsSchema.safeParse({
        ids: [],
        isPublished: true,
      }).success,
    ).toBe(false);

    // togglePublishJewelSchema
    expect(
      togglePublishJewelSchema.safeParse({ isPublished: true }).success,
    ).toBe(true);
    expect(
      togglePublishJewelSchema.safeParse({ isPublished: false }).success,
    ).toBe(true);
    expect(
      togglePublishJewelSchema.safeParse({ isPublished: 'invalid' }).success,
    ).toBe(false);
    expect(
      togglePublishJewelSchema.safeParse({ isPublished: true, unknownField: true })
        .success,
    ).toBe(false);

    // publicationStatus query filter
    expect(jewelQuerySchema.parse({}).publicationStatus).toBe('ALL');
    expect(
      jewelQuerySchema.safeParse({ publicationStatus: 'PUBLISHED' }).success,
    ).toBe(true);
    expect(
      jewelQuerySchema.safeParse({ publicationStatus: 'DRAFT' }).success,
    ).toBe(true);
    expect(
      jewelQuerySchema.safeParse({ publicationStatus: 'INVALID' }).success,
    ).toBe(false);

    // publicShowcaseQuerySchema
    const defaultShowcaseQuery = publicShowcaseQuerySchema.parse({});
    expect(defaultShowcaseQuery.sortBy).toBe('newest');
    expect(defaultShowcaseQuery.page).toBe(1);
    expect(defaultShowcaseQuery.limit).toBe(20);

    expect(
      publicShowcaseQuerySchema.safeParse({
        search: 'Collar',
        categoryId: SAMPLE_UUID,
        sortBy: 'sale_price_desc',
      }).success,
    ).toBe(true);

    // publicJewelShowcaseDtoSchema
    const validPublicDto = publicJewelShowcaseDtoSchema.safeParse({
      id: SAMPLE_UUID,
      sku: 'JOY-0001',
      name: 'Gargantilla de Oro 18K',
      description: 'Pieza artesanal única',
      category: { id: SAMPLE_UUID, name: 'Collares' },
      material: { id: SAMPLE_UUID_2, name: 'Oro 18K' },
      weightGrams: 12.35,
      salePrice: 1200,
      imagePath: 'uploads/jewels/sample.webp',
      isAvailable: true,
      createdAt: new Date().toISOString(),
    });
    expect(validPublicDto.success).toBe(true);
  });

  it('normalizes WhatsApp phone, validates message templates and builds wa.me URLs with fallback', () => {
    const parsedWhatsapp = updateWhatsappSettingsSchema.parse({
      whatsappPhone: ' +591 (7) 123-4567 ',
      whatsappMessageTemplate:
        '  Hola {storeName}, quiero reservar {jewelName} ({sku}) por {price}. ',
    });
    expect(parsedWhatsapp.whatsappPhone).toBe('59171234567');
    expect(parsedWhatsapp.whatsappMessageTemplate).toBe(
      'Hola {storeName}, quiero reservar {jewelName} ({sku}) por {price}.',
    );
    expect(formatWhatsappPhoneDisplay(parsedWhatsapp.whatsappPhone)).toBe(
      '+59171234567',
    );

    // Clearing to empty string normalizes to null
    const cleared = updateWhatsappSettingsSchema.parse({
      whatsappPhone: '   ',
      whatsappMessageTemplate: '',
    });
    expect(cleared.whatsappPhone).toBeNull();
    expect(cleared.whatsappMessageTemplate).toBeNull();

    // Rejects invalid phones & templates
    expect(
      updateWhatsappSettingsSchema.safeParse({
        whatsappPhone: '12345',
        whatsappMessageTemplate: null,
      }).success,
    ).toBe(false);
    expect(
      updateWhatsappSettingsSchema.safeParse({
        whatsappPhone: '059171234567',
        whatsappMessageTemplate: null,
      }).success,
    ).toBe(false);
    expect(
      updateWhatsappSettingsSchema.safeParse({
        whatsappPhone: '+591 abc12345',
        whatsappMessageTemplate: null,
      }).success,
    ).toBe(false);
    expect(
      updateWhatsappSettingsSchema.safeParse({
        whatsappPhone: null,
        whatsappMessageTemplate: 'abc',
      }).success,
    ).toBe(false);
    expect(
      updateWhatsappSettingsSchema.safeParse({
        whatsappPhone: null,
        whatsappMessageTemplate: 'x'.repeat(501),
      }).success,
    ).toBe(false);

    // Partial updateStoreSettingsSchema allows clearing whatsappPhone to null
    expect(
      updateStoreSettingsSchema.parse({ whatsappPhone: null }).whatsappPhone,
    ).toBeNull();
    expect(normalizeWhatsappPhone('+591 71234567')).toBe('59171234567');
    expect(normalizeWhatsappPhone('')).toBeNull();

    // Renders placeholders cleanly without double substitution and preserves unknown tokens
    const msg = renderWhatsappReservationMessage(null, {
      storeName: 'ALEX JOYERÍA',
      jewelName: 'Anillo {sku}',
      sku: 'JOY-0099',
    });
    expect(msg).toBe(
      'Hola ALEX JOYERÍA, deseo reservar e informarme sobre la pieza "Anillo {sku}" (Referencia: JOY-0099).',
    );
    expect(
      renderWhatsappReservationMessage('Hola {sku} {customTag}', {
        storeName: 'ALEX JOYERÍA',
        jewelName: 'Collar',
        sku: 'JOY-0001',
      }),
    ).toBe('Hola JOY-0001 {customTag}');
    expect(DEFAULT_WHATSAPP_RESERVATION_TEMPLATE).toContain('{sku}');

    const linkedUrl = buildWhatsappReservationUrl({
      whatsappPhone: '+591 71234567',
      template: 'Consulta {sku} · {price} · {material} · {category} · {weight}',
      context: {
        storeName: 'ALEX JOYERÍA',
        jewelName: 'Collar',
        sku: 'JOY-0010',
        price: '$450',
        material: 'Oro 18K',
        category: 'Collares',
        weight: '5.0 g',
      },
    });
    expect(linkedUrl.startsWith('https://wa.me/59171234567?text=')).toBe(true);
    expect(decodeURIComponent(linkedUrl)).toContain(
      'Consulta JOY-0010 · $450 · Oro 18K · Collares · 5.0 g',
    );

    const genericUrl = buildWhatsappReservationUrl({
      whatsappPhone: null,
      template: null,
      context: {
        storeName: 'ALEX JOYERÍA',
        jewelName: 'Aretes Sol',
        sku: 'JOY-0022',
      },
    });
    expect(genericUrl.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(genericUrl)).toContain('JOY-0022');

    expect(
      publicShowcaseConfigDtoSchema.safeParse({
        storeName: 'ALEX JOYERÍA',
        currencySymbol: '$',
        currencyCode: 'USD',
        displayDecimals: 0,
        whatsappPhone: '59171234567',
        whatsappMessageTemplate: null,
        categories: [],
        materials: [],
      }).success,
    ).toBe(true);
  });

  it('validates Wavesoft upstream response, query and parallel exchange rate DTO contracts', () => {
    const upstream = wavesoftUpstreamResponseSchema.safeParse({
      date: '2026-09-26',
      official: {
        buy: 12.05,
        sell: 12.05,
        average: 12.05,
        status: 'UPDATED',
        fetchedAt: '2026-09-27T00:32:10.000Z',
      },
      parallel: {
        buy: 13.1,
        sell: 13.25,
        average: 13.18,
        status: 'UPDATED',
        fetchedAt: '2026-09-27T00:32:11.000Z',
      },
    });
    expect(upstream.success).toBe(true);

    expect(
      wavesoftUpstreamResponseSchema.safeParse({
        date: '2026-09-26',
        parallel: {
          buy: -1,
          sell: 13.25,
          average: 13.18,
          status: 'UPDATED',
          fetchedAt: '2026-09-27T00:32:11.000Z',
        },
      }).success,
    ).toBe(false);

    expect(parallelExchangeRateQuerySchema.parse({}).refresh).toBeUndefined();
    expect(
      parallelExchangeRateQuerySchema.parse({ refresh: 'true' }).refresh,
    ).toBe('true');
    expect(
      parallelExchangeRateQuerySchema.safeParse({
        refresh: 'true',
        extra: '1',
      }).success,
    ).toBe(false);

    expect(
      parallelExchangeRateDtoSchema.safeParse({
        available: true,
        configured: true,
        stale: false,
        cached: false,
        reason: 'OK',
        date: '2026-09-26',
        parallel: {
          buy: 13.1,
          sell: 13.25,
          average: 13.18,
          status: 'UPDATED',
          fetchedAt: '2026-09-27T00:32:11.000Z',
        },
        lastCheckedAt: '2026-09-27T00:32:12.000Z',
      }).success,
    ).toBe(true);

    expect(formatExchangeRateValue(13.1)).toBe('13.10');
    expect(formatExchangeRateValue(13.184)).toBe('13.18');
  });
});
