import { ParallelExchangeRateGatewayPort } from '../application/ports/out/parallel-exchange-rate-gateway.port';
import {
  EXCHANGE_RATE_CACHE_TTL_MS,
  EXCHANGE_RATE_REFRESH_COOLDOWN_MS,
  GetParallelExchangeRateUseCase,
} from '../application/use-cases/get-parallel-exchange-rate.use-case';
import { UpstreamExchangeRateFetchResult } from '../domain/parallel-exchange-rate.model';

class StubExchangeRateGateway extends ParallelExchangeRateGatewayPort {
  calls = 0;
  handler: () => Promise<UpstreamExchangeRateFetchResult>;

  constructor(handler: () => Promise<UpstreamExchangeRateFetchResult>) {
    super();
    this.handler = handler;
  }

  async fetchParallelQuote(): Promise<UpstreamExchangeRateFetchResult> {
    this.calls += 1;
    return this.handler();
  }
}

describe('GetParallelExchangeRateUseCase', () => {
  it('returns cached parallel rate within 5-minute TTL and respects manual refresh cooldown', async () => {
    let now = 1_760_000_000_000;
    const gateway = new StubExchangeRateGateway(async () => ({
      kind: 'OK',
      date: '2026-09-26',
      parallel: {
        buy: 13.1,
        sell: 13.25,
        average: 13.18,
        status: 'UPDATED',
        fetchedAt: '2026-09-27T00:32:11.000Z',
      },
    }));

    const useCase = new GetParallelExchangeRateUseCase(gateway, () => now);

    const first = await useCase.execute();
    expect(first.available).toBe(true);
    expect(first.cached).toBe(false);
    expect(first.stale).toBe(false);
    expect(first.parallel?.average).toBe(13.18);
    expect(gateway.calls).toBe(1);

    // Within TTL -> cached hit
    now += 60_000;
    const second = await useCase.execute();
    expect(second.cached).toBe(true);
    expect(gateway.calls).toBe(1);

    // Force refresh past 15s cooldown -> fetches upstream again
    now += EXCHANGE_RATE_REFRESH_COOLDOWN_MS + 1000;
    const refreshed = await useCase.execute({ forceRefresh: true });
    expect(refreshed.cached).toBe(false);
    expect(gateway.calls).toBe(2);

    // Force refresh inside 15s cooldown -> returns cache without hitting upstream
    now += 2000;
    const throttledRefresh = await useCase.execute({ forceRefresh: true });
    expect(throttledRefresh.cached).toBe(true);
    expect(gateway.calls).toBe(2);

    // Past 5-minute TTL -> automatically re-fetches
    now += EXCHANGE_RATE_CACHE_TTL_MS + 1000;
    const expiredTtl = await useCase.execute();
    expect(expiredTtl.cached).toBe(false);
    expect(gateway.calls).toBe(3);
  });

  it('deduplicates concurrent upstream fetches and falls back to stale cache on upstream error', async () => {
    let now = 1_760_000_000_000;
    let shouldFail = false;

    const gateway = new StubExchangeRateGateway(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (shouldFail) {
        return { kind: 'UPSTREAM_ERROR' };
      }
      return {
        kind: 'OK',
        date: '2026-09-26',
        parallel: {
          buy: 13.1,
          sell: 13.25,
          average: 13.18,
          status: 'UPDATED',
          fetchedAt: '2026-09-27T00:32:11.000Z',
        },
      };
    });

    const useCase = new GetParallelExchangeRateUseCase(gateway, () => now);

    const [a, b, c] = await Promise.all([
      useCase.execute(),
      useCase.execute(),
      useCase.execute(),
    ]);
    expect(gateway.calls).toBe(1);
    expect(a.parallel?.buy).toBe(13.1);
    expect(b.parallel?.sell).toBe(13.25);
    expect(c.parallel?.average).toBe(13.18);

    // Upstream fails after TTL expires -> returns stale snapshot gracefully
    now += EXCHANGE_RATE_CACHE_TTL_MS + 1000;
    shouldFail = true;
    const staleRes = await useCase.execute();
    expect(staleRes.available).toBe(true);
    expect(staleRes.stale).toBe(true);
    expect(staleRes.cached).toBe(true);
    expect(staleRes.reason).toBe('UPSTREAM_ERROR');
    expect(staleRes.parallel?.average).toBe(13.18);
  });

  it('returns unconfigured state cleanly when token is absent', async () => {
    const gateway = new StubExchangeRateGateway(async () => ({
      kind: 'NOT_CONFIGURED',
    }));
    const useCase = new GetParallelExchangeRateUseCase(gateway);

    const res = await useCase.execute();
    expect(res.available).toBe(false);
    expect(res.configured).toBe(false);
    expect(res.reason).toBe('NOT_CONFIGURED');
    expect(res.parallel).toBeNull();
  });
});
