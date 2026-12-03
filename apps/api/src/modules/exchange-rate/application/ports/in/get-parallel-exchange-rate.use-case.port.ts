import type { ParallelExchangeRateDto } from '@alex-joyeria/shared-schemas';

export interface GetParallelExchangeRateOptions {
  forceRefresh?: boolean;
}

export abstract class GetParallelExchangeRateUseCasePort {
  abstract execute(
    options?: GetParallelExchangeRateOptions,
  ): Promise<ParallelExchangeRateDto>;
}
