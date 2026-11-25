'use client';

import {
  CircleDollarSign,
  Gem,
  LayoutGrid,
  SlidersHorizontal,
  Tags,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SettingsSectionItem {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  exact?: boolean;
}

export const SETTINGS_SECTIONS: SettingsSectionItem[] = [
  { href: '/settings', label: 'Panel', icon: LayoutGrid, exact: true },
  { href: '/settings/finance', label: 'Financiero', icon: CircleDollarSign },
  { href: '/settings/operations', label: 'Operativo', icon: SlidersHorizontal },
  { href: '/settings/staff', label: 'Personal', icon: Users },
  { href: '/settings/categories', label: 'Categorías', icon: Tags },
  { href: '/settings/materials', label: 'Materiales', icon: Gem },
];

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación de configuración"
      className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-border bg-surface-subtle p-1.5"
    >
      {SETTINGS_SECTIONS.map((item) => {
        const Icon = item.icon;
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold md:min-h-[40px]',
              isActive
                ? 'border-brand-gold/40 bg-accent-surface text-accent-foreground shadow-subtle'
                : 'border-transparent text-muted-foreground hover:bg-card hover:text-foreground',
            )}
          >
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                isActive ? 'text-primary' : 'text-muted-foreground',
              )}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

interface SettingsSubpageHeaderProps {
  title: string;
  description: string;
  actions?: ReactNode;
}

export function SettingsSubpageHeader({
  title,
  description,
  actions,
}: SettingsSubpageHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {description}
          </p>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      <SettingsNav />
    </div>
  );
}
