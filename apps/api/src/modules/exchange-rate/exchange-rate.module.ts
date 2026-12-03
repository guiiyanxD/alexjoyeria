import { Module } from '@nestjs/common';
import { GetParallelExchangeRateUseCasePort } from './application/ports/in/get-parallel-exchange-rate.use-case.port';
import { ParallelExchangeRateGatewayPort } from './application/ports/out/parallel-exchange-rate-gateway.port';
import { GetParallelExchangeRateUseCase } from './application/use-cases/get-parallel-exchange-rate.use-case';
import { ExchangeRateController } from './infrastructure/http/exchange-rate.controller';
import { WavesoftExchangeRateAdapter } from './infrastructure/http/wavesoft-exchange-rate.adapter';

@Module({
  controllers: [ExchangeRateController],
  providers: [
    {
      provide: ParallelExchangeRateGatewayPort,
      useClass: WavesoftExchangeRateAdapter,
    },
    {
      provide: GetParallelExchangeRateUseCasePort,
      useClass: GetParallelExchangeRateUseCase,
    },
  ],
  exports: [GetParallelExchangeRateUseCasePort],
})
export class ExchangeRateModule {}
