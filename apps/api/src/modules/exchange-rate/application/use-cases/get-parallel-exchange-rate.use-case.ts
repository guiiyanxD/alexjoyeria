import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ParallelExchangeRateDto } from '@alex-joyeria/shared-schemas';
import { ParallelExchangeRateSnapshot } from '../../domain/parallel-exchange-rate.model';
import {
  GetParallelExchangeRateOptions,
  GetParallelExchangeRateUseCasePort,
} from '../ports/in/get-parallel-exchange-rate.use-case.port';
import { ParallelExchangeRateGatewayPort } from '../ports/out/parallel-exchange-rate-gateway.port';

export const EXCHANGE_RATE_CACHE_TTL_MS = 5 * 60 * 1000;
export const EXCHANGE_RATE_REFRESH_COOLDOWN_MS = 15 * 1000;
export const EXCHANGE_RATE_CLOCK = Symbol('EXCHANGE_RATE_CLOCK');

@Injectable()
export class GetParallelExchangeRateUseCase extends GetParallelExchangeRateUseCasePort {
  private cachedSnapshot: ParallelExchangeRateSnapshot | null = null;
  private inflightRequest: Promise<ParallelExchangeRateDto> | null = null;
  private readonly nowMs: () => number;

  constructor(
    private readonly gateway: ParallelExchangeRateGatewayPort,
    @Optional()
    @Inject(EXCHANGE_RATE_CLOCK)
    nowMs?: () => number,
  ) {
    super();
    this.nowMs = nowMs ?? Date.now;
  }

  async execute(
    options: GetParallelExchangeRateOptions = {},
  ): Promise<ParallelExchangeRateDto> {
    const forceRefresh = options.forceRefresh ?? false;
    const now = this.nowMs();

    if (this.cachedSnapshot) {
      const ageMs = now - this.cachedSnapshot.cachedAtMs;
      const withinTtl = ageMs < EXCHANGE_RATE_CACHE_TTL_MS;
      const withinRefreshCooldown = ageMs < EXCHANGE_RATE_REFRESH_COOLDOWN_MS;

      if ((!forceRefresh && withinTtl) || (forceRefresh && withinRefreshCooldown)) {
        return {
          available: true,
          configured: true,
          stale: false,
          cached: true,
          reason: 'OK',
          date: this.cachedSnapshot.date,
          parallel: this.cachedSnapshot.parallel,
          lastCheckedAt: new Date(this.cachedSnapshot.cachedAtMs).toISOString(),
        };
      }
    }

    if (this.inflightRequest) {
      return this.inflightRequest;
    }

    this.inflightRequest = this.fetchAndUpdateCache().finally(() => {
      this.inflightRequest = null;
    });

    return this.inflightRequest;
  }

  private async fetchAndUpdateCache(): Promise<ParallelExchangeRateDto> {
    const checkedAtMs = this.nowMs();
    const checkedAtIso = new Date(checkedAtMs).toISOString();
    const result = await this.gateway.fetchParallelQuote();

    if (result.kind === 'OK') {
      this.cachedSnapshot = {
        date: result.date,
        parallel: result.parallel,
        cachedAtMs: checkedAtMs,
      };
      return {
        available: true,
        configured: true,
        stale: false,
        cached: false,
        reason: 'OK',
        date: result.date,
        parallel: result.parallel,
        lastCheckedAt: checkedAtIso,
      };
    }

    if (result.kind === 'NOT_CONFIGURED') {
      return {
        available: false,
        configured: false,
        stale: false,
        cached: false,
        reason: 'NOT_CONFIGURED',
        date: null,
        parallel: null,
        lastCheckedAt: checkedAtIso,
      };
    }

    if (this.cachedSnapshot) {
      return {
        available: true,
        configured: true,
        stale: true,
        cached: true,
        reason: 'UPSTREAM_ERROR',
        date: this.cachedSnapshot.date,
        parallel: this.cachedSnapshot.parallel,
        lastCheckedAt: checkedAtIso,
      };
    }

    return {
      available: false,
      configured: true,
      stale: false,
      cached: false,
      reason: 'UPSTREAM_ERROR',
      date: null,
      parallel: null,
      lastCheckedAt: checkedAtIso,
    };
  }
}
