'use client';

import {
  ChevronLeft,
  ChevronRight,
  Gem,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShoppingBag,
  Sun,
  UserCircle,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ParallelRateWidget } from '@/components/layout/parallel-rate-widget';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { useAuth } from '@/lib/auth-context';
import {
  cn,
  getDefaultHomePath,
  getInitials,
  getMediaUrl,
} from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: typeof Gem;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/pos', label: 'Punto de Venta', icon: ShoppingBag },
  { href: '/inventory', label: 'Inventario', icon: Gem },
  { href: '/settings', label: 'Configuración', icon: Settings, adminOnly: true },
  { href: '/profile', label: 'Mi Perfil', icon: UserCircle },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, operationalSettings } = useAuth();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (window.innerWidth >= 768 && window.innerWidth < 1024) {
      setCollapsed(true);
    }
  }, []);

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === 'ADMIN',
  );

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const renderNavLinks = (isCompact: boolean, onSelect?: () => void) => (
    <nav className="min-h-0 flex-1 overflow-y-auto space-y-1 px-2.5 py-4" aria-label="Navegación principal">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            aria-current={isActive ? 'page' : undefined}
            title={isCompact ? item.label : undefined}
            className={cn(
              'group flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
              isActive
                ? 'border border-brand-gold/35 bg-accent-surface text-accent-foreground'
                : 'border border-transparent text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
              isCompact && 'justify-center px-2',
            )}
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0 transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
              )}
              aria-hidden="true"
            />
            {!isCompact ? <span className="truncate">{item.label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  const renderUserFooter = (isCompact: boolean) => {
    const avatarSrc = getMediaUrl(user?.avatarPath);
    const roleLabel = user?.role === 'ADMIN' ? 'Administrador' : 'Vendedor';

    return (
      <div className="border-t border-border p-3 space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Cambiar tema claro u oscuro"
          className={cn(
            'flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold md:min-h-[40px]',
            isCompact && 'justify-center px-2',
          )}
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="h-4 w-4 text-brand-gold shrink-0" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          )}
          {!isCompact ? (
            <span>
              {mounted && resolvedTheme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}
            </span>
          ) : null}
        </button>

        {user ? (
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg bg-card p-2 border border-border',
              isCompact && 'justify-center',
            )}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={user.fullName}
                className="h-9 w-9 shrink-0 rounded-full object-cover border border-brand-gold/40"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-surface text-xs font-semibold text-accent-foreground border border-brand-gold/30">
                {getInitials(user.fullName)}
              </div>
            )}
            {!isCompact ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.fullName}
                </p>
                <Badge tone="gold" className="mt-0.5 px-2 py-0 text-xs">
                  {roleLabel}
                </Badge>
              </div>
            ) : null}
            {!isCompact ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void logout()}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="h-11 w-11 min-h-[44px] min-w-[44px] md:h-9 md:w-9 md:min-h-[36px] md:min-w-[36px] shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        ) : null}

        {isCompact && user ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => void logout()}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="w-full"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop & Tablet Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:sticky md:top-0 md:z-40 md:h-screen border-r border-border bg-surface-subtle transition-[width] duration-200 print:hidden',
          collapsed ? 'w-[72px]' : 'w-[244px]',
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-border px-3',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <Link
            href={getDefaultHomePath(user?.role)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold rounded-lg"
          >
            <BrandLogo compact={collapsed} />
          </Link>
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Contraer barra lateral"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expandir barra lateral"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {renderNavLinks(collapsed)}
        <ParallelRateWidget mode={collapsed ? 'rail' : 'expanded'} />
        {renderUserFooter(collapsed)}
      </aside>

      {/* Mobile Header + Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-sm sm:px-4 md:hidden print:hidden">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="min-h-[44px] min-w-[44px]"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <BrandLogo />
          </div>
          <div className="flex items-center gap-1.5">
            <ParallelRateWidget mode="mobile-header" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="min-h-[44px] min-w-[44px]"
              onClick={toggleTheme}
              aria-label="Cambiar tema claro u oscuro"
            >
              {mounted && resolvedTheme === 'dark' ? (
                <Sun className="h-5 w-5 text-brand-gold" />
              ) : (
                <Moon className="h-5 w-5 text-primary" />
              )}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-7xl">
            <span className="sr-only">{operationalSettings.storeName}</span>
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Slide-Over Navigation */}
      <Sheet
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        title="ALEX JOYERÍA"
        side="left"
      >
        <div className="flex h-full flex-col justify-between">
          {renderNavLinks(false, () => setMobileNavOpen(false))}
          <div>
            <ParallelRateWidget mode="expanded" />
            {renderUserFooter(false)}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
