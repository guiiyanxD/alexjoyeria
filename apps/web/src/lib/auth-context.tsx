'use client';

import type {
  AuthUserDto,
  OperationalSettingsDto,
} from '@alex-joyeria/shared-schemas';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest, ApiClientError } from './api-client';

const DEFAULT_OPERATIONAL_SETTINGS: OperationalSettingsDto = {
  storeName: 'ALEX JOYERÍA',
  currencyCode: 'USD',
  currencySymbol: '$',
  displayDecimals: 0,
  defaultProfitAmount: 150,
  lowStockThreshold: 3,
  whatsappPhone: null,
  whatsappMessageTemplate: null,
};

interface AuthContextValue {
  user: AuthUserDto | null;
  operationalSettings: OperationalSettingsDto;
  isLoading: boolean;
  setSessionUser: (user: AuthUserDto | null) => void;
  refreshSession: () => Promise<void>;
  refreshOperationalSettings: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [operationalSettings, setOperationalSettings] =
    useState<OperationalSettingsDto>(DEFAULT_OPERATIONAL_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  const refreshOperationalSettings = useCallback(async () => {
    try {
      const res = await apiRequest<OperationalSettingsDto>(
        '/settings/operational',
      );
      setOperationalSettings(res.data);
    } catch {
      // Fallback to default settings if user must change initial password first
    }
  }, []);

  const refreshSession = useCallback(async () => {
    if (pathname === '/login') {
      setIsLoading(false);
      return;
    }

    try {
      const meRes = await apiRequest<{ user: AuthUserDto }>('/auth/me');
      setUser(meRes.data.user);
      if (!meRes.data.user.mustChangePassword) {
        await refreshOperationalSettings();
      }
    } catch (error) {
      setUser(null);
      const isPublicPath =
        pathname === '/' ||
        pathname === '/catalogo' ||
        pathname.startsWith('/catalogo/');
      if (
        error instanceof ApiClientError &&
        error.status === 401 &&
        pathname !== '/login' &&
        !isPublicPath
      ) {
        router.replace('/login');
      }
    } finally {
      setIsLoading(false);
    }
  }, [pathname, refreshOperationalSettings, router]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' }, false);
    } finally {
      setUser(null);
      router.replace('/login');
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        operationalSettings,
        isLoading,
        setSessionUser: setUser,
        refreshSession,
        refreshOperationalSettings,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
