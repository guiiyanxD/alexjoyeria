import { z } from 'zod';
import { roundMoney } from '../common/common.schema.js';

export const wavesoftQuoteSchema = z.object({
  buy: z.number().finite().positive(),
  sell: z.number().finite().positive(),
  average: z.number().finite().positive(),
  status: z.string().trim().min(1),
  fetchedAt: z.string().trim().min(1),
});

export const wavesoftUpstreamResponseSchema = z.object({
  date: z.string().trim().min(1),
  official: wavesoftQuoteSchema.optional(),
  parallel: wavesoftQuoteSchema,
});

export const parallelExchangeRateQuerySchema = z
  .object({
    refresh: z.enum(['true', 'false']).optional(),
  })
  .strict();

export const PARALLEL_EXCHANGE_RATE_REASONS = [
  'OK',
  'NOT_CONFIGURED',
  'UPSTREAM_ERROR',
] as const;

export type ParallelExchangeRateReason =
  (typeof PARALLEL_EXCHANGE_RATE_REASONS)[number];

export const parallelExchangeRateDtoSchema = z.object({
  available: z.boolean(),
  configured: z.boolean(),
  stale: z.boolean(),
  cached: z.boolean(),
  reason: z.enum(PARALLEL_EXCHANGE_RATE_REASONS),
  date: z.string().nullable(),
  parallel: wavesoftQuoteSchema.nullable(),
  lastCheckedAt: z.string(),
});

export type WavesoftQuoteDto = z.infer<typeof wavesoftQuoteSchema>;
export type WavesoftUpstreamResponse = z.infer<
  typeof wavesoftUpstreamResponseSchema
>;
export type ParallelExchangeRateQuery = z.infer<
  typeof parallelExchangeRateQuerySchema
>;
export type ParallelExchangeRateDto = z.infer<
  typeof parallelExchangeRateDtoSchema
>;

export function formatExchangeRateValue(value: number): string {
  return roundMoney(value).toFixed(2);
}
