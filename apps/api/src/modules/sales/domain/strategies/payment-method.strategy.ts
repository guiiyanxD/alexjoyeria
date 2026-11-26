import { ValidationDomainException } from '../../../../common/domain/domain.exception';
import { roundToTwoDecimals } from '../utils/money';

export type DomainPaymentMethod = 'CASH';

export interface PaymentSettlementResult {
  method: DomainPaymentMethod;
  amountTendered: number;
  changeAmount: number;
}

export interface PaymentMethodStrategy {
  readonly method: DomainPaymentMethod;
  settle(
    paidTotalAmount: number,
    amountTendered: number,
  ): PaymentSettlementResult;
}

export class CashPaymentMethodStrategy implements PaymentMethodStrategy {
  public readonly method: DomainPaymentMethod = 'CASH';

  settle(
    paidTotalAmount: number,
    amountTendered: number,
  ): PaymentSettlementResult {
    const normalizedTotal = roundToTwoDecimals(paidTotalAmount);
    const normalizedTendered = roundToTwoDecimals(amountTendered);

    if (!Number.isFinite(normalizedTendered) || normalizedTendered < 0) {
      throw new ValidationDomainException(
        'El monto recibido en efectivo debe ser válido y no negativo',
      );
    }

    if (normalizedTendered + 1e-6 < normalizedTotal) {
      throw new ValidationDomainException(
        'El monto recibido en efectivo es insuficiente para cubrir el total de la venta',
      );
    }

    return {
      method: 'CASH',
      amountTendered: normalizedTendered,
      changeAmount: Math.max(
        0,
        roundToTwoDecimals(normalizedTendered - normalizedTotal),
      ),
    };
  }
}

export class PaymentMethodRegistry {
  private readonly strategies = new Map<
    DomainPaymentMethod,
    PaymentMethodStrategy
  >();

  constructor(
    strategies: PaymentMethodStrategy[] = [new CashPaymentMethodStrategy()],
  ) {
    for (const strategy of strategies) {
      this.strategies.set(strategy.method, strategy);
    }
  }

  resolve(method: DomainPaymentMethod): PaymentMethodStrategy {
    const strategy = this.strategies.get(method);
    if (!strategy) {
      throw new ValidationDomainException(
        `Método de pago no soportado: ${method}`,
      );
    }
    return strategy;
  }
}
