'use client';

import { loginSchema, type AuthUserDto } from '@alex-joyeria/shared-schemas';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Suspense,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { BrandEmblemHero } from '@/components/brand/brand-logo';
import { HeroFacetCanvas } from '@/components/features/catalogo/hero-facet-canvas';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordField } from '@/components/ui/password-field';
import { ThemeToggleButton } from '@/components/ui/theme-toggle';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { getDefaultHomePath } from '@/lib/utils';

function resolveSafeRedirect(
  rawRedirect: string | null,
  fallbackPath: string,
): string {
  if (
    !rawRedirect ||
    rawRedirect === '/' ||
    !rawRedirect.startsWith('/') ||
    rawRedirect.startsWith('//') ||
    rawRedirect.includes('\\') ||
    /[\u0000-\u001f\u007f]/.test(rawRedirect)
  ) {
    return fallbackPath;
  }
  try {
    const parsed = new URL(rawRedirect, 'https://localhost');
    if (
      parsed.origin !== 'https://localhost' ||
      !parsed.pathname.startsWith('/') ||
      parsed.pathname.startsWith('//')
    ) {
      return fallbackPath;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallbackPath;
  }
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSessionUser, refreshOperationalSettings } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [checkingRefresh, setCheckingRefresh] = useState(true);

  const rawRedirect = searchParams.get('redirect_to');

  useEffect(() => {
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
        router.replace(
          resolveSafeRedirect(
            rawRedirect,
            getDefaultHomePath(res.data.user.role),
          ),
        );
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
  }, [rawRedirect, refreshOperationalSettings, router, setSessionUser]);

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
      router.replace(
        resolveSafeRedirect(
          rawRedirect,
          getDefaultHomePath(res.data.user.role),
        ),
      );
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
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-background px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <HeroFacetCanvas />

      {/* Barra superior discreta sobre el cristal */}
      <div className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
        <Link
          href="/catalogo"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border/80 bg-card/85 px-4 text-xs font-semibold text-foreground shadow-subtle backdrop-blur-md transition-colors hover:border-brand-gold/50 hover:bg-accent-surface hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Volver al catálogo</span>
        </Link>

        <ThemeToggleButton className="rounded-full bg-card/85 backdrop-blur-md md:h-11 md:w-11 md:min-h-[44px] md:min-w-[44px]" />
      </div>

      {/* Layout Asimétrico: Formulario Glass a la Izquierda + Firma Monumental a la Derecha */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col-reverse items-center justify-center gap-10 py-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Columna Izquierda: Tarjeta Atelier Glass */}
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-md justify-self-center lg:col-span-5 lg:justify-self-start"
        >
          <div className="relative overflow-hidden rounded-[32px] border border-border/80 bg-card/90 p-8 shadow-elevated backdrop-blur-xl sm:p-10 before:pointer-events-none before:absolute before:-top-24 before:left-1/2 before:h-48 before:w-64 before:-translate-x-1/2 before:rounded-full before:bg-brand-gold/10 before:blur-3xl">
            <div className="relative mb-6">
              <h1
                id="login-heading"
                className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                Acceso al Sistema
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Ingresa con tu correo institucional y contraseña
              </p>
            </div>

            {checkingRefresh ? (
              <div className="space-y-4 py-4" aria-busy="true">
                <div className="h-11 md:h-10 w-full animate-pulse rounded-2xl bg-surface-subtle" />
                <div className="h-11 md:h-10 w-full animate-pulse rounded-2xl bg-surface-subtle" />
                <div className="h-12 w-full animate-pulse rounded-full bg-surface-subtle" />
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="relative space-y-4" noValidate>
                {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Correo electrónico</Label>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@alexjoyeria.com"
                    value={email}
                    className="rounded-2xl bg-surface-subtle/60 focus:bg-card"
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? 'login-email-error' : undefined
                    }
                  />
                  {fieldErrors.email ? (
                    <p id="login-email-error" className="text-xs text-destructive">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="login-password">Contraseña</Label>
                  <PasswordField
                    id="login-password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    className="rounded-2xl bg-surface-subtle/60 focus:bg-card"
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'login-password-error' : undefined
                    }
                  />
                  {fieldErrors.password ? (
                    <p id="login-password-error" className="text-xs text-destructive">
                      {fieldErrors.password}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  variant="goldShine"
                  size="lg"
                  className="mt-4 h-12 w-full text-base font-semibold"
                  isLoading={submitting}
                >
                  Iniciar Sesión
                </Button>
              </form>
            )}
          </div>
        </section>

        {/* Columna Derecha: Emblema SVG Libre + Marca Monumental */}
        <section
          aria-label="Identidad ALEX JOYERÍA"
          className="flex flex-col items-center justify-center lg:col-span-7"
        >
          <div className="group flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-6 sm:text-left">
            <BrandEmblemHero className="h-24 w-24 sm:h-28 sm:w-28 lg:h-36 lg:w-36" />
            <div className="space-y-1.5">
              <p className="font-display text-4xl font-bold leading-[1.04] tracking-[-0.02em] text-foreground sm:text-5xl lg:text-6xl">
                Alex Joyería
              </p>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground sm:text-sm">
                Alta Joyería &amp; Gestión
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-background px-4 py-10">
          <div className="h-80 w-full max-w-md animate-pulse rounded-[32px] border border-border/60 bg-card/70 backdrop-blur-md" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
