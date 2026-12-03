import type { UpstreamExchangeRateFetchResult } from '../../../domain/parallel-exchange-rate.model';

export abstract class ParallelExchangeRateGatewayPort {
  abstract fetchParallelQuote(): Promise<UpstreamExchangeRateFetchResult>;
}
