import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiErrorResponse } from '@alex-joyeria/shared-schemas';
import { DomainException } from '../../domain/domain.exception';

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof DomainException) {
      const body: ApiErrorResponse = {
        success: false,
        error: {
          code: exception.code,
          message: exception.message,
          details: exception.details,
        },
        timestamp: new Date().toISOString(),
      };
      response.status(exception.statusCode).json(body);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();
      const message =
        typeof rawResponse === 'string'
          ? rawResponse
          : typeof rawResponse === 'object' &&
              rawResponse !== null &&
              'message' in rawResponse &&
              typeof (rawResponse as { message: unknown }).message === 'string'
            ? (rawResponse as { message: string }).message
            : exception.message;

      const resolvedMessage =
        status === HttpStatus.PAYLOAD_TOO_LARGE
          ? 'La imagen supera el tamaño máximo permitido'
          : message;

      const code =
        status === HttpStatus.TOO_MANY_REQUESTS
          ? 'RATE_LIMIT_EXCEEDED'
          : status === HttpStatus.PAYLOAD_TOO_LARGE
            ? 'PAYLOAD_TOO_LARGE'
            : status === HttpStatus.FORBIDDEN
              ? 'FORBIDDEN'
              : status === HttpStatus.UNAUTHORIZED
                ? 'UNAUTHORIZED'
                : 'HTTP_ERROR';

      const body: ApiErrorResponse = {
        success: false,
        error: {
          code,
          message: resolvedMessage,
        },
        timestamp: new Date().toISOString(),
      };
      response.status(status).json(body);
      return;
    }

    this.logger.error(
      'Unhandled server exception',
      exception instanceof Error ? exception.stack : String(exception),
    );

    const fallback: ApiErrorResponse = {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Ocurrió un error interno inesperado',
      },
      timestamp: new Date().toISOString(),
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(fallback);
  }
}
