import { Controller, Get, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ParallelExchangeRateDto,
  ParallelExchangeRateQuery,
  parallelExchangeRateQuerySchema,
} from '@alex-joyeria/shared-schemas';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import { GetParallelExchangeRateUseCasePort } from '../../application/ports/in/get-parallel-exchange-rate.use-case.port';

@Controller('exchange-rate')
export class ExchangeRateController {
  constructor(
    private readonly getParallelExchangeRateUseCase: GetParallelExchangeRateUseCasePort,
  ) {}

  @Get('parallel')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async getParallel(
    @Query(new ZodValidationPipe(parallelExchangeRateQuerySchema))
    query: ParallelExchangeRateQuery,
  ): Promise<ParallelExchangeRateDto> {
    return this.getParallelExchangeRateUseCase.execute({
      forceRefresh: query.refresh === 'true',
    });
  }
}
