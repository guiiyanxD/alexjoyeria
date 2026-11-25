import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  PaginationMeta,
} from '@alex-joyeria/shared-schemas';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestResult<T> {
  data: T;
  meta?: PaginationMeta;
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function attemptSilentRefresh(): Promise<boolean> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      try {
        const res = await fetch('/api/v1/auth/refresh', {
          method: 'POST',
          credentials: 'include',
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        activeRefreshPromise = null;
      }
    })();
  }
  return activeRefreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnUnauthorized = true,
): Promise<ApiRequestResult<T>> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = new Headers(options.headers);
  if (!isFormData && options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`/api/v1${normalizedPath}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  const errorCode = payload && !payload.success ? payload.error.code : null;
  const isRefreshableUnauthorized =
    !errorCode ||
    errorCode === 'ACCESS_TOKEN_MISSING' ||
    errorCode === 'INVALID_ACCESS_TOKEN';

  if (
    response.status === 401 &&
    retryOnUnauthorized &&
    !normalizedPath.startsWith('/auth/login') &&
    !normalizedPath.startsWith('/auth/refresh') &&
    isRefreshableUnauthorized
  ) {
    const refreshed = await attemptSilentRefresh();
    if (refreshed) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!response.ok || !payload || !payload.success) {
    const errPayload = payload && !payload.success ? payload.error : null;
    throw new ApiClientError(
      response.status,
      errPayload?.code ?? 'REQUEST_FAILED',
      errPayload?.message ?? 'No fue posible completar la solicitud',
      errPayload?.details,
    );
  }

  return {
    data: payload.data,
    meta: payload.meta,
  };
}
