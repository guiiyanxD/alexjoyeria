'use client';

import type { ParallelExchangeRateDto } from '@alex-joyeria/shared-schemas';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from './api-client';
import { useAuth } from './auth-context';

const CLIENT_POLL_INTERVAL_MS = 5 * 60 * 1000;

interface ExchangeRateContextValue {
  data: ParallelExchangeRateDto | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refreshRate: (force?: boolean) => Promise<void>;
}

const DEFAULT_CONTEXT_VALUE: ExchangeRateContextValue = {
  data: null,
  loading: false,
  refreshing: false,
  error: null,
  refreshRate: async () => {},
};

const ExchangeRateContext = createContext<ExchangeRateContextValue>(
  DEFAULT_CONTEXT_VALUE,
);

export function ExchangeRateProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const mustChangePassword = user?.mustChangePassword ?? false;

  const [data, setData] = useState<ParallelExchangeRateDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const fetchRate = useCallback(
    async (force = false) => {
      if (!userId || mustChangePassword) {
        return;
      }

      if (force) {
        setRefreshing(true);
      } else if (!hasLoadedRef.current) {
        setLoading(true);
      }
      setError(null);

      try {
        const suffix = force ? '?refresh=true' : '';
        const res = await apiRequest<ParallelExchangeRateDto>(
          `/exchange-rate/parallel${suffix}`,
        );
        hasLoadedRef.current = true;
        setData(res.data);
      } catch {
        setError('No se pudo consultar el tipo de cambio paralelo');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId, mustChangePassword],
  );

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!userId || mustChangePassword) {
      hasLoadedRef.current = false;
      setData(null);
      setError(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    void fetchRate(false);

    const timer = window.setInterval(() => {
      void fetchRate(false);
    }, CLIENT_POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [authLoading, userId, mustChangePassword, fetchRate]);

  const refreshRate = useCallback(
    async (force = true) => {
      await fetchRate(force);
    },
    [fetchRate],
  );

  const effectiveLoading = loading || (authLoading && !hasLoadedRef.current);

  const value = useMemo<ExchangeRateContextValue>(
    () => ({
      data,
      loading: effectiveLoading,
      refreshing,
      error,
      refreshRate,
    }),
    [data, effectiveLoading, refreshing, error, refreshRate],
  );

  return (
    <ExchangeRateContext.Provider value={value}>
      {children}
    </ExchangeRateContext.Provider>
  );
}

export function useParallelExchangeRate(): ExchangeRateContextValue {
  return useContext(ExchangeRateContext);
}
