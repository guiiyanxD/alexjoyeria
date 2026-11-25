'use client';

import { loginSchema } from '@alex-joyeria/shared-schemas';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Suspense,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import type { AuthUserDto } from '@alex-joyeria/shared-schemas';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSessionUser, refreshOperationalSettings } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [checkingRefresh, setCheckingRefresh] = useState(true);

  const rawRedirect = searchParams.get('redirect_to') || '/inventory';
  const safeRedirect = useMemo(() => {
    if (
      !rawRedirect.startsWith('/') ||
      rawRedirect.startsWith('//') ||
      rawRedirect.includes('\\') ||
      /[\u0000-\u001f\u007f]/.test(rawRedirect)
    ) {
      return '/inventory';
    }
    try {
      const parsed = new URL(rawRedirect, 'https://localhost');
      if (
        parsed.origin !== 'https://localhost' ||
        !parsed.pathname.startsWith('/') ||
        parsed.pathname.startsWith('//')
      ) {
        return '/inventory';
      }
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return '/inventory';
    }
  }, [rawRedirect]);

  useEffect(() => {
    setMounted(true);
    let cancelled = false;

    const trySilentRefresh = async () => {
      try {
        const res = await apiRequest<{ user: AuthUserDto }>(
          '/auth/refresh',
          { method: 'POST' },
          false,
        );
        if (cancelled) return;
        setSessionUser(res.data.user);
        if (res.data.user.mustChangePassword) {
          router.replace('/change-password');
          return;
        }
        await refreshOperationalSettings();
        router.replace(safeRedirect);
      } catch {
        if (!cancelled) {
          setCheckingRefresh(false);
        }
      }
    };

    void trySilentRefresh();
    return () => {
      cancelled = true;
    };
  }, [safeRedirect, refreshOperationalSettings, router, setSessionUser]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'email') nextErrors.email = issue.message;
        if (issue.path[0] === 'password') nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUserDto }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        },
        false,
      );
      setSessionUser(res.data.user);
      if (res.data.user.mustChangePassword) {
        router.replace('/change-password');
        return;
      }
      await refreshOperationalSettings();
      router.replace(safeRedirect);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg('Error de conexión con el servidor');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Cambiar tema claro u oscuro"
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="h-4 w-4 text-brand-gold" />
          ) : (
            <Moon className="h-4 w-4 text-primary" />
          )}
        </Button>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-elevated sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          {mounted && resolvedTheme === 'dark' ? (
            <div className="mb-4 rounded-xl border border-brand-gold/40 bg-surface-subtle px-6 py-4 shadow-subtle">
              <BrandLogo />
            </div>
          ) : (
            <div className="mb-4 overflow-hidden rounded-xl border border-brand-gold/40 bg-card px-5 py-2.5 shadow-subtle">
              <img
                src="/images/logo.jpeg"
                alt="ALEX JOYERÍA"
                className="h-20 w-auto object-contain mix-blend-multiply"
              />
            </div>
          )}
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Acceso al Sistema
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ingresa con tu correo institucional y contraseña
          </p>
        </div>

        {checkingRefresh ? (
          <div className="space-y-4 py-4" aria-busy="true">
            <div className="h-10 w-full animate-pulse rounded-lg bg-surface-subtle" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-surface-subtle" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-surface-subtle" />
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
            {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

            <div className="space-y-1.5">
              <Label htmlFor="login-email">Correo electrónico</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="nombre@alexjoyeria.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email ? (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Contraseña</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-xs text-destructive">{fieldErrors.password}</p>
              ) : null}
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-2 w-full"
              isLoading={submitting}
            >
              Iniciar Sesión
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-64 w-full max-w-md animate-pulse rounded-2xl bg-surface-subtle" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
