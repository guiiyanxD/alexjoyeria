export interface ParallelQuote {
  buy: number;
  sell: number;
  average: number;
  status: string;
  fetchedAt: string;
}

export interface ParallelExchangeRateSnapshot {
  date: string;
  parallel: ParallelQuote;
  cachedAtMs: number;
}

export type UpstreamExchangeRateFetchResult =
  | {
      kind: 'OK';
      date: string;
      parallel: ParallelQuote;
    }
  | {
      kind: 'NOT_CONFIGURED';
    }
  | {
      kind: 'UPSTREAM_ERROR';
    };
