import { ValidationDomainException } from '../../../../common/domain/domain.exception';
import {
  hasAtMostTwoDecimals,
  roundToTwoDecimals,
} from '../utils/money';

export type DomainPaymentCurrency = 'USD' | 'BOB';

export interface CurrencyConversionResult {
  currency: DomainPaymentCurrency;
  exchangeRate: number | null;
  paidTotalAmount: number;
}

export interface CurrencyConversionStrategy {
  readonly currency: DomainPaymentCurrency;
  convert(
    officialUsdTotal: number,
    exchangeRate?: number | null,
  ): CurrencyConversionResult;
}

export class UsdCurrencyStrategy implements CurrencyConversionStrategy {
  public readonly currency: DomainPaymentCurrency = 'USD';

  convert(officialUsdTotal: number): CurrencyConversionResult {
    return {
      currency: 'USD',
      exchangeRate: null,
      paidTotalAmount: roundToTwoDecimals(officialUsdTotal),
    };
  }
}

export class BobCurrencyStrategy implements CurrencyConversionStrategy {
  public readonly currency: DomainPaymentCurrency = 'BOB';

  convert(
    officialUsdTotal: number,
    exchangeRate?: number | null,
  ): CurrencyConversionResult {
    if (
      exchangeRate === null ||
      exchangeRate === undefined ||
      !Number.isFinite(exchangeRate) ||
      exchangeRate <= 0
    ) {
      throw new ValidationDomainException(
        'Ingresa un tipo de cambio válido mayor a 0 para cobrar en Bs',
      );
    }

    if (!hasAtMostTwoDecimals(exchangeRate)) {
      throw new ValidationDomainException(
        'El tipo de cambio permite como máximo 2 decimales',
      );
    }

    return {
      currency: 'BOB',
      exchangeRate: roundToTwoDecimals(exchangeRate),
      paidTotalAmount: roundToTwoDecimals(officialUsdTotal * exchangeRate),
    };
  }
}

export class CurrencyConversionRegistry {
  private readonly strategies = new Map<
    DomainPaymentCurrency,
    CurrencyConversionStrategy
  >();

  constructor(strategies: CurrencyConversionStrategy[] = [
    new UsdCurrencyStrategy(),
    new BobCurrencyStrategy(),
  ]) {
    for (const strategy of strategies) {
      this.strategies.set(strategy.currency, strategy);
    }
  }

  resolve(currency: DomainPaymentCurrency): CurrencyConversionStrategy {
    const strategy = this.strategies.get(currency);
    if (!strategy) {
      throw new ValidationDomainException(
        `Moneda de pago no soportada: ${currency}`,
      );
    }
    return strategy;
  }
}
