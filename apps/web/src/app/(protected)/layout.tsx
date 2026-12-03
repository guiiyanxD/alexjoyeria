import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { ExchangeRateProvider } from '@/lib/exchange-rate-context';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <ExchangeRateProvider>
      <AppShell>{children}</AppShell>
    </ExchangeRateProvider>
  );
}
