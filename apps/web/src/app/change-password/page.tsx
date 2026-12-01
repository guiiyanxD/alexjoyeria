'use client';

import {
  changeInitialPasswordSchema,
  type AuthUserDto,
} from '@alex-joyeria/shared-schemas';
import { KeyRound, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PasswordField } from '@/components/ui/password-field';
import { ThemeToggleButton } from '@/components/ui/theme-toggle';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { getDefaultHomePath } from '@/lib/utils';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, setSessionUser, refreshOperationalSettings, logout } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const parsed = changeInitialPasswordSchema.safeParse({
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const next: { newPassword?: string; confirmPassword?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'newPassword') next.newPassword = issue.message;
        if (issue.path[0] === 'confirmPassword') {
          next.confirmPassword = issue.message;
        }
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUserDto }>(
        '/auth/change-initial-password',
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        },
      );
      setSessionUser(res.data.user);
      await refreshOperationalSettings();
      router.replace(getDefaultHomePath(res.data.user.role));
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg('No fue posible actualizar la contraseña');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 pt-20 pb-10 sm:py-10">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggleButton />
      </div>

      <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-border/80 bg-card p-8 shadow-elevated sm:p-10 before:pointer-events-none before:absolute before:-top-24 before:left-1/2 before:h-48 before:w-64 before:-translate-x-1/2 before:rounded-full before:bg-brand-gold/10 before:blur-3xl">
        <div className="relative mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-4" />
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-brand-gold/40 bg-accent-surface text-primary shadow-subtle">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            Actualiza tu contraseña inicial
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {user ? `Hola ${user.fullName}, ` : ''}por seguridad debes elegir
            una contraseña personal antes de ingresar.
          </p>
        </div>

        <Alert tone="info" className="mb-5">
          <span id="password-requirements">
            Usa mínimo 8 caracteres combinando al menos una letra y un número.
          </span>
        </Alert>

        <form onSubmit={(e) => void handleSubmit(e)} className="relative space-y-4" noValidate>
          {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

          <div className="space-y-1.5">
            <Label htmlFor="new-password">Nueva contraseña</Label>
            <PasswordField
              id="new-password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={newPassword}
              className="rounded-2xl bg-surface-subtle/50 focus:bg-card"
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.newPassword)}
              aria-describedby={
                fieldErrors.newPassword
                  ? 'new-password-error'
                  : 'password-requirements'
              }
            />
            {fieldErrors.newPassword ? (
              <p id="new-password-error" className="text-xs text-destructive">
                {fieldErrors.newPassword}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirmar nueva contraseña</Label>
            <PasswordField
              id="confirm-password"
              autoComplete="new-password"
              placeholder="Repite tu nueva contraseña"
              value={confirmPassword}
              className="rounded-2xl bg-surface-subtle/50 focus:bg-card"
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? 'confirm-password-error'
                  : undefined
              }
            />
            {fieldErrors.confirmPassword ? (
              <p
                id="confirm-password-error"
                className="text-xs text-destructive"
              >
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="goldShine"
            size="lg"
            className="w-full"
            isLoading={submitting}
          >
            Guardar y Continuar
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full rounded-full"
            onClick={() => void logout()}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </div>
  );
}
