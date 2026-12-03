import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { wavesoftUpstreamResponseSchema } from '@alex-joyeria/shared-schemas';
import { ParallelExchangeRateGatewayPort } from '../../application/ports/out/parallel-exchange-rate-gateway.port';
import { UpstreamExchangeRateFetchResult } from '../../domain/parallel-exchange-rate.model';

const DEFAULT_WAVESOFT_API_URL = 'https://wavesoft.cloud/api/v1/tc';
const UPSTREAM_TIMEOUT_MS = 5000;

@Injectable()
export class WavesoftExchangeRateAdapter extends ParallelExchangeRateGatewayPort {
  private readonly logger = new Logger(WavesoftExchangeRateAdapter.name);
  private readonly apiUrl: string;
  private readonly apiToken: string;

  constructor(configService: ConfigService) {
    super();
    const configuredUrl =
      configService.get<string>('WAVESOFT_API_URL')?.trim() ?? '';
    this.apiUrl = configuredUrl || DEFAULT_WAVESOFT_API_URL;
    this.apiToken =
      configService.get<string>('WAVESOFT_API_TOKEN')?.trim() ?? '';
  }

  async fetchParallelQuote(): Promise<UpstreamExchangeRateFetchResult> {
    if (!this.apiToken) {
      return { kind: 'NOT_CONFIGURED' };
    }

    if (
      !this.apiUrl.startsWith('https://') &&
      !this.apiUrl.startsWith('http://')
    ) {
      this.logger.warn('WAVESOFT_API_URL tiene un esquema inválido');
      return { kind: 'UPSTREAM_ERROR' };
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.logger.warn(
          `Wavesoft respondió estado HTTP ${response.status} al consultar tipo de cambio`,
        );
        return { kind: 'UPSTREAM_ERROR' };
      }

      const rawPayload: unknown = await response.json();
      const parsed = wavesoftUpstreamResponseSchema.safeParse(rawPayload);
      if (!parsed.success) {
        this.logger.warn(
          'La respuesta de Wavesoft no cumple el contrato esperado para parallel',
        );
        return { kind: 'UPSTREAM_ERROR' };
      }

      return {
        kind: 'OK',
        date: parsed.data.date,
        parallel: parsed.data.parallel,
      };
    } catch (error) {
      const reason =
        error instanceof Error ? error.name : 'UNKNOWN_FETCH_ERROR';
      this.logger.warn(`Error consultando API de Wavesoft (${reason})`);
      return { kind: 'UPSTREAM_ERROR' };
    }
  }
}
