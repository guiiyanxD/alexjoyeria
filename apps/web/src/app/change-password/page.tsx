'use client';

import {
  changeInitialPasswordSchema,
  type AuthUserDto,
} from '@alex-joyeria/shared-schemas';
import { Eye, EyeOff, KeyRound, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, setSessionUser, refreshOperationalSettings, logout } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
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
      router.replace('/inventory');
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
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-elevated sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-4" />
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-brand-gold/40 bg-accent-surface text-primary">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">
            Actualiza tu contraseña inicial
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user ? `Hola ${user.fullName}, ` : ''}por seguridad debes elegir
            una contraseña personal antes de ingresar.
          </p>
        </div>

        <Alert tone="info" className="mb-5">
          Usa mínimo 8 caracteres combinando al menos una letra y un número.
        </Alert>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

          <div className="space-y-1.5">
            <Label htmlFor="new-password">Nueva contraseña</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.newPassword)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                aria-label={
                  showPasswords ? 'Ocultar contraseñas' : 'Ver contraseñas'
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
              >
                {showPasswords ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.newPassword ? (
              <p className="text-xs text-destructive">
                {fieldErrors.newPassword}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirmar nueva contraseña</Label>
            <Input
              id="confirm-password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
            />
            {fieldErrors.confirmPassword ? (
              <p className="text-xs text-destructive">
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={submitting}
          >
            Guardar y Continuar
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => void logout()}
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </div>
  );
}
