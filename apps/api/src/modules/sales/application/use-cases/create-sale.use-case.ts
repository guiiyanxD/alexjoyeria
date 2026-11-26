import { Injectable } from '@nestjs/common';
import {
  CreateSaleInput,
  roundMoney2,
  SaleDto,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { ConflictDomainException } from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { StaffLookupPort } from '../../../staff/application/ports/in/staff-lookup.port';
import { SaleItemEntity } from '../../domain/entities/sale-item.entity';
import { SaleEntity } from '../../domain/entities/sale.entity';
import { CurrencyConversionRegistry } from '../../domain/strategies/currency-conversion.strategy';
import { PaymentMethodRegistry } from '../../domain/strategies/payment-method.strategy';
import { CreateSaleUseCasePort } from '../ports/in/sales.use-cases.port';
import { SalesRepositoryPort } from '../ports/out/sales-repository.port';
import { hydrateSalesWithStaffNames } from './sale-hydration.helper';

@Injectable()
export class CreateSaleUseCase extends CreateSaleUseCasePort {
  private readonly currencyRegistry: CurrencyConversionRegistry;
  private readonly paymentRegistry: PaymentMethodRegistry;

  constructor(
    private readonly salesRepo: SalesRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly staffLookup: StaffLookupPort,
  ) {
    super();
    this.currencyRegistry = new CurrencyConversionRegistry();
    this.paymentRegistry = new PaymentMethodRegistry();
  }

  async execute(
    actorId: string,
    role: UserRole,
    input: CreateSaleInput,
  ): Promise<SaleDto> {
    const branch = await this.branchContext.resolveDefaultBranch();

    const existing = await this.salesRepo.findByIdempotencyKey(
      branch.branchId,
      input.idempotencyKey,
    );
    if (existing) {
      if (existing.props.sellerId !== actorId) {
        throw new ConflictDomainException(
          'La clave de idempotencia pertenece a otra operación',
          'IDEMPOTENCY_KEY_CONFLICT',
        );
      }
      const [hydrated] = await hydrateSalesWithStaffNames(
        [existing],
        this.staffLookup,
      );
      return hydrated!.toProjectionForRole(role);
    }

    const currencyStrategy = this.currencyRegistry.resolve(
      input.paymentCurrency,
    );
    const paymentStrategy = this.paymentRegistry.resolve(input.paymentMethod);

    // Fail-fast on invalid exchange rate before acquiring database row locks
    currencyStrategy.convert(0, input.exchangeRate);

    const namesMap = await this.staffLookup.getNamesByIds([actorId]);
    const sellerName = namesMap.get(actorId) ?? 'Personal de tienda';

    const { sale } = await this.salesRepo.executeSaleTransactional({
      branchId: branch.branchId,
      sellerId: actorId,
      idempotencyKey: input.idempotencyKey,
      items: input.items.map((item) => ({
        jewelId: item.jewelId,
        quantity: item.quantity,
      })),
      buildSale: ({ saleId, saleNumber, snapshots }) => {
        const snapshotById = new Map(
          snapshots.map((snapshot) => [snapshot.jewelId, snapshot] as const),
        );

        const itemEntities = input.items.map((requested) => {
          const snapshot = snapshotById.get(requested.jewelId);
          if (!snapshot) {
            throw new Error('Snapshot mismatch during sale creation');
          }

          return SaleItemEntity.createFromPricing({
            id: generateUuidV7(),
            saleId,
            jewelId: snapshot.jewelId,
            jewelSku: snapshot.sku,
            jewelName: snapshot.name,
            categoryName: snapshot.categoryName,
            materialName: snapshot.materialName,
            weightGrams: snapshot.weightGrams,
            quantity: requested.quantity,
            officialUnitPrice: snapshot.salePrice,
            unitDiscount: requested.unitDiscount,
            unitArrivalPrice: snapshot.arrivalPrice,
            actorRole: role,
          });
        });

        const subtotalAmount = roundMoney2(
          itemEntities.reduce(
            (sum, item) =>
              sum + item.props.officialUnitPrice * item.props.quantity,
            0,
          ),
        );
        const discountTotalAmount = roundMoney2(
          itemEntities.reduce(
            (sum, item) => sum + item.props.unitDiscount * item.props.quantity,
            0,
          ),
        );
        const totalAmount = roundMoney2(
          itemEntities.reduce((sum, item) => sum + item.props.lineTotal, 0),
        );
        const totalArrivalCost = roundMoney2(
          itemEntities.reduce(
            (sum, item) =>
              sum + item.props.unitArrivalPrice * item.props.quantity,
            0,
          ),
        );
        const totalProfit = roundMoney2(
          itemEntities.reduce((sum, item) => sum + item.props.lineProfit, 0),
        );

        const converted = currencyStrategy.convert(
          totalAmount,
          input.exchangeRate,
        );
        const settled = paymentStrategy.settle(
          converted.paidTotalAmount,
          input.amountTendered,
        );

        const isCasualCustomer = input.isCasualCustomer;
        const customerName = isCasualCustomer
          ? 'Comprador casual'
          : (input.customerName?.trim() ?? 'Cliente');
        const customerPhone = isCasualCustomer
          ? null
          : input.customerPhone?.trim() || null;

        return new SaleEntity({
          id: saleId,
          branchId: branch.branchId,
          sellerId: actorId,
          sellerName,
          saleNumber,
          idempotencyKey: input.idempotencyKey,
          status: 'COMPLETED',
          isCasualCustomer,
          customerName,
          customerPhone,
          paymentMethod: settled.method,
          paymentCurrency: converted.currency,
          exchangeRate: converted.exchangeRate,
          subtotalAmount,
          discountTotalAmount,
          totalAmount,
          totalArrivalCost,
          totalProfit,
          paidTotalAmount: converted.paidTotalAmount,
          amountTendered: settled.amountTendered,
          changeAmount: settled.changeAmount,
          voidedAt: null,
          voidedById: null,
          voidedByName: null,
          voidReason: null,
          createdAt: new Date(),
          items: itemEntities,
        });
      },
    });

    const [hydrated] = await hydrateSalesWithStaffNames(
      [sale],
      this.staffLookup,
    );
    return hydrated!.toProjectionForRole(role);
  }
}
