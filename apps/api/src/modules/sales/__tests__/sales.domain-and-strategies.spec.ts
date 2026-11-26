import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
  UnprocessableDomainException,
  ValidationDomainException,
} from '../../../common/domain/domain.exception';
import { BranchContext, BranchContextPort } from '../../../common/application/ports/branch-context.port';
import { StaffLookupPort } from '../../staff/application/ports/in/staff-lookup.port';
import {
  ExecuteSaleTransactionalInput,
  SalesRepositoryPort,
  VoidSaleTransactionalInput,
} from '../application/ports/out/sales-repository.port';
import { CreateSaleUseCase } from '../application/use-cases/create-sale.use-case';
import {
  GetSaleByIdUseCase,
  ListSalesUseCase,
} from '../application/use-cases/query-sales.use-case';
import { VoidSaleUseCase } from '../application/use-cases/void-sale.use-case';
import { SaleItemEntity } from '../domain/entities/sale-item.entity';
import { SaleEntity } from '../domain/entities/sale.entity';
import {
  BobCurrencyStrategy,
  CurrencyConversionRegistry,
  UsdCurrencyStrategy,
} from '../domain/strategies/currency-conversion.strategy';
import {
  CashPaymentMethodStrategy,
  PaymentMethodRegistry,
} from '../domain/strategies/payment-method.strategy';
import { roundToTwoDecimals } from '../domain/utils/money';

class FakeBranchContext extends BranchContextPort {
  async resolveDefaultBranch(): Promise<BranchContext> {
    return { branchId: 'branch-1', code: 'MAIN', name: 'Casa Matriz' };
  }
}

class FakeStaffLookup extends StaffLookupPort {
  async getNamesByIds(ids: string[]): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    for (const id of ids) {
      map.set(id, id === 'admin-1' ? 'Admin Prueba' : 'Vendedor Prueba');
    }
    return map;
  }
}

class InMemorySalesRepository extends SalesRepositoryPort {
  public byId = new Map<string, SaleEntity>();
  public byIdempotency = new Map<string, SaleEntity>();
  public lastRestrictedSellerId: string | undefined;

  async findById(
    _branchId: string,
    saleId: string,
  ): Promise<SaleEntity | null> {
    return this.byId.get(saleId) ?? null;
  }

  async findByIdempotencyKey(
    _branchId: string,
    idempotencyKey: string,
  ): Promise<SaleEntity | null> {
    return this.byIdempotency.get(idempotencyKey) ?? null;
  }

  async findPaginated(
    _branchId: string,
    query: { restrictedSellerId?: string },
  ): Promise<{ items: SaleEntity[]; total: number }> {
    this.lastRestrictedSellerId = query.restrictedSellerId;
    const all = Array.from(this.byId.values()).filter(
      (s) =>
        !query.restrictedSellerId ||
        s.props.sellerId === query.restrictedSellerId,
    );
    return { items: all, total: all.length };
  }

  async executeSaleTransactional(
    input: ExecuteSaleTransactionalInput,
  ): Promise<{ sale: SaleEntity; replayed: boolean }> {
    const existing = this.byIdempotency.get(input.idempotencyKey);
    if (existing) {
      return { sale: existing, replayed: true };
    }
    const sale = input.buildSale({
      saleId: 'sale-created-1',
      saleNumber: 'VTA-0001',
      snapshots: [
        {
          jewelId: input.items[0]!.jewelId,
          sku: 'JOY-0001',
          name: 'Anillo Prueba',
          categoryName: 'Anillos',
          materialName: 'Oro 18K',
          weightGrams: 4.5,
          arrivalPrice: 300,
          salePrice: 450,
          previousStock: 3,
          newStock: 3 - input.items[0]!.quantity,
        },
      ],
    });
    this.byId.set(sale.props.id, sale);
    this.byIdempotency.set(input.idempotencyKey, sale);
    return { sale, replayed: false };
  }

  async voidSaleTransactional(
    input: VoidSaleTransactionalInput,
  ): Promise<SaleEntity> {
    const existing = this.byId.get(input.saleId);
    if (!existing) {
      throw new NotFoundDomainException('Venta no encontrada');
    }
    const voided = new SaleEntity({
      ...existing.props,
      status: 'VOIDED',
      voidedAt: new Date(),
      voidedById: input.voidedById,
      voidReason: input.reason,
    });
    this.byId.set(voided.props.id, voided);
    return voided;
  }
}

describe('Sales Domain, Strategies & Blind-Cost Invariants', () => {
  it('converts USD and BOB with strict 2-decimal exchange rate rules', () => {
    const registry = new CurrencyConversionRegistry();
    const usd = registry.resolve('USD');
    const bob = registry.resolve('BOB');

    expect(usd).toBeInstanceOf(UsdCurrencyStrategy);
    expect(bob).toBeInstanceOf(BobCurrencyStrategy);

    expect(usd.convert(450)).toEqual({
      currency: 'USD',
      exchangeRate: null,
      paidTotalAmount: 450,
    });

    expect(bob.convert(150, 6.96)).toEqual({
      currency: 'BOB',
      exchangeRate: 6.96,
      paidTotalAmount: 1044,
    });

    expect(bob.convert(100.1, 7.15)).toEqual({
      currency: 'BOB',
      exchangeRate: 7.15,
      paidTotalAmount: 715.72,
    });

    expect(() => bob.convert(100, null)).toThrow(ValidationDomainException);
    expect(() => bob.convert(100, 0)).toThrow(ValidationDomainException);
    expect(() => bob.convert(100, 6.965)).toThrow(ValidationDomainException);
  });

  it('settles cash payment and rejects insufficient tender', () => {
    const registry = new PaymentMethodRegistry();
    const cash = registry.resolve('CASH');
    expect(cash).toBeInstanceOf(CashPaymentMethodStrategy);

    expect(cash.settle(1044, 1100)).toEqual({
      method: 'CASH',
      amountTendered: 1100,
      changeAmount: 56,
    });

    expect(() => cash.settle(1044, 1043.99)).toThrow(
      ValidationDomainException,
    );
  });

  it('enforces unitPrice >= arrivalPrice for both ADMIN and SELLER without leaking cost to SELLER', () => {
    const validItem = SaleItemEntity.createFromPricing({
      id: 'item-1',
      saleId: 'sale-1',
      jewelId: 'jewel-1',
      jewelSku: 'JOY-0001',
      jewelName: 'Anillo Oro',
      categoryName: 'Anillos',
      materialName: 'Oro 18K',
      weightGrams: 4.5,
      quantity: 2,
      officialUnitPrice: 450,
      unitDiscount: 50,
      unitArrivalPrice: 300,
      actorRole: 'SELLER',
    });

    expect(validItem.props.unitPrice).toBe(400);
    expect(validItem.props.lineTotal).toBe(800);
    expect(validItem.props.lineProfit).toBe(200);

    try {
      SaleItemEntity.createFromPricing({
        id: 'item-2',
        saleId: 'sale-1',
        jewelId: 'jewel-1',
        jewelSku: 'JOY-0001',
        jewelName: 'Anillo Oro',
        categoryName: 'Anillos',
        materialName: 'Oro 18K',
        weightGrams: 4.5,
        quantity: 1,
        officialUnitPrice: 450,
        unitDiscount: 200,
        unitArrivalPrice: 300,
        actorRole: 'SELLER',
      });
      throw new Error('Should reject below-arrival discount');
    } catch (error) {
      expect(error).toBeInstanceOf(UnprocessableDomainException);
      expect((error as UnprocessableDomainException).code).toBe(
        'BELOW_ARRIVAL_PRICE',
      );
      // Must NOT expose numeric arrival price 300 in SELLER error
      expect((error as Error).message).not.toContain('300');
    }

    expect(() =>
      SaleItemEntity.createFromPricing({
        id: 'item-3',
        saleId: 'sale-1',
        jewelId: 'jewel-1',
        jewelSku: 'JOY-0001',
        jewelName: 'Anillo Oro',
        categoryName: 'Anillos',
        materialName: 'Oro 18K',
        weightGrams: 4.5,
        quantity: 1,
        officialUnitPrice: 450,
        unitDiscount: 200,
        unitArrivalPrice: 300,
        actorRole: 'ADMIN',
      }),
    ).toThrow(UnprocessableDomainException);
  });

  it('projects sale DTO strictly by role (hiding cost & profit from SELLER)', () => {
    const item = SaleItemEntity.createFromPricing({
      id: 'item-1',
      saleId: 'sale-1',
      jewelId: 'jewel-1',
      jewelSku: 'JOY-0001',
      jewelName: 'Anillo Oro',
      categoryName: 'Anillos',
      materialName: 'Oro 18K',
      weightGrams: 4.5,
      quantity: 1,
      officialUnitPrice: 450,
      unitDiscount: 50,
      unitArrivalPrice: 300,
      actorRole: 'SELLER',
    });

    const sale = new SaleEntity({
      id: 'sale-1',
      branchId: 'branch-1',
      sellerId: 'seller-1',
      sellerName: 'Vendedor POS',
      saleNumber: 'VTA-0001',
      idempotencyKey: 'idem-1',
      status: 'COMPLETED',
      isCasualCustomer: true,
      customerName: 'Comprador casual',
      customerPhone: null,
      paymentMethod: 'CASH',
      paymentCurrency: 'USD',
      exchangeRate: null,
      subtotalAmount: 450,
      discountTotalAmount: 50,
      totalAmount: 400,
      totalArrivalCost: 300,
      totalProfit: 100,
      paidTotalAmount: 400,
      amountTendered: 500,
      changeAmount: 100,
      voidedAt: null,
      voidedById: null,
      voidedByName: null,
      voidReason: null,
      createdAt: new Date(),
      items: [item],
    });

    const sellerDto = sale.toProjectionForRole('SELLER');
    expect('totalArrivalCost' in sellerDto).toBe(false);
    expect('totalProfit' in sellerDto).toBe(false);
    expect('marginPercent' in sellerDto).toBe(false);
    expect('unitArrivalPrice' in sellerDto.items[0]!).toBe(false);
    expect('lineProfit' in sellerDto.items[0]!).toBe(false);

    const adminDto = sale.toProjectionForRole('ADMIN');
    expect('totalProfit' in adminDto).toBe(true);
    if ('totalProfit' in adminDto) {
      expect(adminDto.totalProfit).toBe(100);
      expect(adminDto.totalArrivalCost).toBe(300);
      expect(adminDto.marginPercent).toBe(25);
      expect(adminDto.items[0]!.unitArrivalPrice).toBe(300);
    }
  });

  it('handles Number.EPSILON rounding and DISCOUNT_EXCEEDS_PRICE guard', () => {
    expect(roundToTwoDecimals(1.005)).toBe(1.01);

    expect(() =>
      SaleItemEntity.createFromPricing({
        id: 'item-err',
        saleId: 'sale-err',
        jewelId: 'jewel-1',
        jewelSku: 'JOY-0001',
        jewelName: 'Anillo Oro',
        categoryName: 'Anillos',
        materialName: 'Oro 18K',
        weightGrams: 4.5,
        quantity: 1,
        officialUnitPrice: 450,
        unitDiscount: 500,
        unitArrivalPrice: 300,
        actorRole: 'SELLER',
      }),
    ).toThrow(UnprocessableDomainException);
  });

  it('orchestrates CreateSaleUseCase, ListSalesUseCase, GetSaleByIdUseCase and VoidSaleUseCase with strict RBAC', async () => {
    const repo = new InMemorySalesRepository();
    const branch = new FakeBranchContext();
    const staff = new FakeStaffLookup();

    const createUseCase = new CreateSaleUseCase(repo, branch, staff);
    const listUseCase = new ListSalesUseCase(repo, branch, staff);
    const getUseCase = new GetSaleByIdUseCase(repo, branch, staff);
    const voidUseCase = new VoidSaleUseCase(repo, branch, staff);

    const idemKey = '01936b8e-7c3a-7000-8000-000000000099';
    const createdBySeller = await createUseCase.execute('seller-1', 'SELLER', {
      idempotencyKey: idemKey,
      isCasualCustomer: true,
      paymentMethod: 'CASH',
      paymentCurrency: 'BOB',
      exchangeRate: 6.96,
      amountTendered: 2800,
      items: [
        {
          jewelId: '01936b8e-7c3a-7000-8000-000000000001',
          quantity: 1,
          unitDiscount: 50,
        },
      ],
    });

    expect(createdBySeller.saleNumber).toBe('VTA-0001');
    expect('totalProfit' in createdBySeller).toBe(false);
    expect(createdBySeller.paidTotalAmount).toBe(2784);
    expect(createdBySeller.changeAmount).toBe(16);

    // Replaying same idempotencyKey from another actor throws ConflictDomainException
    await expect(
      createUseCase.execute('seller-2', 'SELLER', {
        idempotencyKey: idemKey,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 450,
        items: [
          {
            jewelId: '01936b8e-7c3a-7000-8000-000000000001',
            quantity: 1,
            unitDiscount: 0,
          },
        ],
      }),
    ).rejects.toThrow(ConflictDomainException);

    // SELLER list sets restrictedSellerId and GetSaleById blocks cross-seller lookup
    const sellerList = await listUseCase.execute('seller-1', 'SELLER', {
      page: 1,
      limit: 20,
      status: 'ALL',
    });
    expect(repo.lastRestrictedSellerId).toBe('seller-1');
    expect(sellerList.items).toHaveLength(1);

    await expect(
      getUseCase.execute('seller-2', 'SELLER', createdBySeller.id),
    ).rejects.toThrow(ForbiddenDomainException);

    await expect(
      getUseCase.execute('admin-1', 'ADMIN', 'missing-sale-id'),
    ).rejects.toThrow(NotFoundDomainException);

    // ADMIN voids sale and receives full ADMIN projection
    const voided = await voidUseCase.execute('admin-1', createdBySeller.id, {
      reason: 'Cliente cambió de opinión',
    });
    expect(voided.status).toBe('VOIDED');
    expect(voided.voidedBy?.fullName).toBe('Admin Prueba');
    expect('totalProfit' in voided).toBe(true);
  });
});
