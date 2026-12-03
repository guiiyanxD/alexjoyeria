import { ConfigService } from '@nestjs/config';
import { WavesoftExchangeRateAdapter } from '../infrastructure/http/wavesoft-exchange-rate.adapter';

describe('WavesoftExchangeRateAdapter', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns NOT_CONFIGURED when WAVESOFT_API_TOKEN is empty', async () => {
    const config = new ConfigService({ WAVESOFT_API_TOKEN: '   ' });
    const adapter = new WavesoftExchangeRateAdapter(config);

    const result = await adapter.fetchParallelQuote();
    expect(result).toEqual({ kind: 'NOT_CONFIGURED' });
  });

  it('sends Bearer token and parses valid parallel quote from Wavesoft', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        date: '2026-09-26',
        official: {
          buy: 12.05,
          sell: 12.05,
          average: 12.05,
          status: 'UPDATED',
          fetchedAt: '2026-09-27T00:32:10.000Z',
        },
        parallel: {
          buy: 13.1,
          sell: 13.25,
          average: 13.18,
          status: 'UPDATED',
          fetchedAt: '2026-09-27T00:32:11.000Z',
        },
      }),
    });
    global.fetch = mockFetch as unknown as typeof fetch;

    const config = new ConfigService({
      WAVESOFT_API_URL: 'https://wavesoft.cloud/api/v1/tc',
      WAVESOFT_API_TOKEN: 'secret-token-123',
    });
    const adapter = new WavesoftExchangeRateAdapter(config);

    const result = await adapter.fetchParallelQuote();
    expect(mockFetch).toHaveBeenCalledWith(
      'https://wavesoft.cloud/api/v1/tc',
      expect.objectContaining({
        method: 'GET',
        headers: {
          Authorization: 'Bearer secret-token-123',
          Accept: 'application/json',
        },
      }),
    );
    expect(result).toEqual({
      kind: 'OK',
      date: '2026-09-26',
      parallel: {
        buy: 13.1,
        sell: 13.25,
        average: 13.18,
        status: 'UPDATED',
        fetchedAt: '2026-09-27T00:32:11.000Z',
      },
    });
  });

  it('returns UPSTREAM_ERROR on non-200 status, malformed payload, or invalid URL scheme', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 502,
    }) as unknown as typeof fetch;

    const config = new ConfigService({
      WAVESOFT_API_TOKEN: 'secret-token-123',
    });
    const adapter = new WavesoftExchangeRateAdapter(config);
    expect(await adapter.fetchParallelQuote()).toEqual({
      kind: 'UPSTREAM_ERROR',
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ date: '2026-09-26' }),
    }) as unknown as typeof fetch;
    expect(await adapter.fetchParallelQuote()).toEqual({
      kind: 'UPSTREAM_ERROR',
    });

    const badUrlAdapter = new WavesoftExchangeRateAdapter(
      new ConfigService({
        WAVESOFT_API_URL: 'ftp://invalid.local/tc',
        WAVESOFT_API_TOKEN: 'secret-token-123',
      }),
    );
    expect(await badUrlAdapter.fetchParallelQuote()).toEqual({
      kind: 'UPSTREAM_ERROR',
    });
  });
});
