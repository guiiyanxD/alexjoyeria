import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { ApiSuccessResponse, PaginationMeta } from '@alex-joyeria/shared-schemas';
import { map, Observable } from 'rxjs';

export class PaginatedResult<T> {
  constructor(
    public readonly items: T[],
    public readonly meta: PaginationMeta,
  ) {}
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    return next.handle().pipe(
      map((payload: unknown): unknown => {
        if (payload instanceof StreamableFile) {
          return payload;
        }
        if (payload instanceof PaginatedResult) {
          const wrapped: ApiSuccessResponse<unknown[]> = {
            success: true,
            data: payload.items,
            meta: payload.meta,
            timestamp: new Date().toISOString(),
          };
          return wrapped;
        }
        const wrapped: ApiSuccessResponse<unknown> = {
          success: true,
          data: payload ?? null,
          timestamp: new Date().toISOString(),
        };
        return wrapped;
      }),
    );
  }
}
