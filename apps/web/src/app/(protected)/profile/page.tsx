'use client';

import {
  changeOwnPasswordSchema,
  updateOwnPersonalInfoSchema,
  type StaffMemberDto,
} from '@alex-joyeria/shared-schemas';
import { Camera, KeyRound, Loader2, Lock, Save } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordField } from '@/components/ui/password-field';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import {
  cn,
  getInitials,
  getMediaUrl,
  validateUploadImageFile,
} from '@/lib/utils';

type PersonalFieldErrors = {
  fullName?: string;
  phone?: string;
};

type PasswordFieldErrors = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

export default function ProfilePage() {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState<StaffMemberDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [personalSuccess, setPersonalSuccess] = useState<string | null>(null);
  const [personalFieldErrors, setPersonalFieldErrors] =
    useState<PersonalFieldErrors>({});

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] =
    useState<PasswordFieldErrors>({});

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest<StaffMemberDto>('/profile');
      setProfile(res.data);
      setFullName(res.data.fullName);
      setPhone(res.data.phone ?? '');
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cargar tu perfil',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateUploadImageFile(file);
    if (validationError) {
      setAvatarError(validationError);
      setAvatarSuccess(null);
      event.target.value = '';
      return;
    }

    setAvatarError(null);
    setAvatarSuccess(null);
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest<StaffMemberDto>('/profile/avatar', {
        method: 'POST',
        body: formData,
      });
      setProfile(res.data);
      await refreshSession();
      setAvatarSuccess('Fotografía de perfil actualizada.');
    } catch (error) {
      setAvatarError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo actualizar la fotografía',
      );
    } finally {
      event.target.value = '';
      setUploadingAvatar(false);
    }
  };

  const handlePersonalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPersonalError(null);
    setPersonalSuccess(null);
    setPersonalFieldErrors({});

    const parsed = updateOwnPersonalInfoSchema.safeParse({
      fullName,
      phone: phone.trim() ? phone.trim() : null,
    });
    if (!parsed.success) {
      const nextErrors: PersonalFieldErrors = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'fullName') nextErrors.fullName = issue.message;
        if (issue.path[0] === 'phone') nextErrors.phone = issue.message;
      }
      setPersonalFieldErrors(nextErrors);
      setPersonalError(
        parsed.error.issues[0]?.message ?? 'Verifica tus datos personales',
      );
      return;
    }

    setSavingPersonal(true);
    try {
      const res = await apiRequest<StaffMemberDto>('/profile', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setProfile(res.data);
      setFullName(res.data.fullName);
      setPhone(res.data.phone ?? '');
      await refreshSession();
      setPersonalSuccess('Tus datos personales fueron actualizados.');
    } catch (error) {
      setPersonalError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible actualizar tus datos personales',
      );
    } finally {
      setSavingPersonal(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    setPasswordFieldErrors({});

    const parsed = changeOwnPasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: PasswordFieldErrors = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'currentPassword') {
          nextErrors.currentPassword = issue.message;
        }
        if (issue.path[0] === 'newPassword') {
          nextErrors.newPassword = issue.message;
        }
        if (issue.path[0] === 'confirmPassword') {
          nextErrors.confirmPassword = issue.message;
        }
      }
      setPasswordFieldErrors(nextErrors);
      setPasswordError(
        parsed.error.issues[0]?.message ?? 'Verifica las contraseñas ingresadas',
      );
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiRequest<StaffMemberDto>('/profile', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setProfile(res.data);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshSession();
      setPasswordSuccess(
        'Contraseña actualizada correctamente. Tus sesiones anteriores han sido renovadas.',
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === 'INVALID_CURRENT_PASSWORD') {
          setPasswordFieldErrors({ currentPassword: error.message });
        }
        setPasswordError(error.message);
      } else {
        setPasswordError('No fue posible actualizar tu contraseña');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    );
  }

  const avatarUrl = getMediaUrl(profile?.avatarPath);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Mi Perfil
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Administra tus datos personales, fotografía y contraseña de acceso
        </p>
      </div>

      {loadError ? (
        <Alert tone="error" title="No se pudo cargar tu perfil">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadProfile()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      {profile ? (
        <div className="space-y-6">
          {/* Tarjeta de identidad y fotografía */}
          <Card>
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={profile.fullName}
                      className="h-20 w-20 shrink-0 rounded-full border-2 border-brand-gold/50 object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-brand-gold/40 bg-accent-surface text-xl font-bold text-accent-foreground"
                    >
                      {getInitials(profile.fullName)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold leading-snug text-foreground">
                      {profile.fullName}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone={profile.role === 'ADMIN' ? 'gold' : 'neutral'}>
                        {profile.role === 'ADMIN' ? 'Administrador' : 'Vendedor'}
                      </Badge>
                      <Badge tone={profile.isActive ? 'success' : 'destructive'}>
                        {profile.isActive ? 'Cuenta activa' : 'Inactiva'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-1 sm:text-right">
                  <label
                    aria-disabled={uploadingAvatar}
                    className={cn(
                      'inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-card focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-gold focus-within:ring-offset-2 focus-within:ring-offset-background',
                      uploadingAvatar && 'pointer-events-none opacity-65',
                    )}
                  >
                    {uploadingAvatar ? (
                      <Loader2
                        className="h-4 w-4 animate-spin text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <Camera
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {uploadingAvatar ? 'Subiendo...' : 'Actualizar foto'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleAvatarChange(e)}
                      disabled={uploadingAvatar}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-xs text-muted-foreground">
                    JPG, PNG o WebP · máx. 5 MB
                  </p>
                </div>
              </div>

              {avatarError ? <Alert tone="error">{avatarError}</Alert> : null}
              {avatarSuccess ? (
                <Alert tone="success">{avatarSuccess}</Alert>
              ) : null}
            </CardContent>
          </Card>

          {/* Formulario 1: Información Personal */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold leading-snug text-foreground">
                Información Personal
              </h2>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void handlePersonalSubmit(e)}
                className="space-y-5"
                noValidate
              >
                {personalError ? (
                  <Alert tone="error">{personalError}</Alert>
                ) : null}
                {personalSuccess ? (
                  <Alert tone="success">{personalSuccess}</Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="profile-email">
                    Correo electrónico (Inmutable)
                  </Label>
                  <div className="relative">
                    <Input
                      id="profile-email"
                      value={profile.email}
                      disabled
                      readOnly
                      aria-describedby="profile-email-note"
                      className="pr-10"
                    />
                    <Lock
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <p
                    id="profile-email-note"
                    className="text-xs text-muted-foreground"
                  >
                    Por trazabilidad de auditoría, el correo de acceso no puede
                    modificarse.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-fullname">Nombre completo</Label>
                    <Input
                      id="profile-fullname"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (personalFieldErrors.fullName) {
                          setPersonalFieldErrors((prev) => ({
                            ...prev,
                            fullName: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(personalFieldErrors.fullName)}
                      aria-describedby={
                        personalFieldErrors.fullName
                          ? 'profile-fullname-error'
                          : undefined
                      }
                    />
                    {personalFieldErrors.fullName ? (
                      <p
                        id="profile-fullname-error"
                        className="text-xs text-destructive"
                      >
                        {personalFieldErrors.fullName}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-phone">Teléfono (opcional)</Label>
                    <Input
                      id="profile-phone"
                      autoComplete="tel"
                      placeholder="+591 70000000"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (personalFieldErrors.phone) {
                          setPersonalFieldErrors((prev) => ({
                            ...prev,
                            phone: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(personalFieldErrors.phone)}
                      aria-describedby={
                        personalFieldErrors.phone
                          ? 'profile-phone-error'
                          : undefined
                      }
                    />
                    {personalFieldErrors.phone ? (
                      <p
                        id="profile-phone-error"
                        className="text-xs text-destructive"
                      >
                        {personalFieldErrors.phone}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    isLoading={savingPersonal}
                    className="w-full md:w-auto"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Guardar Datos
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Formulario 2: Cambiar Contraseña */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold leading-snug text-foreground">
                Seguridad y Contraseña
              </h2>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void handlePasswordSubmit(e)}
                className="space-y-5"
                noValidate
              >
                {passwordError ? (
                  <Alert tone="error">{passwordError}</Alert>
                ) : null}
                {passwordSuccess ? (
                  <Alert tone="success">{passwordSuccess}</Alert>
                ) : null}

                <p
                  id="profile-pass-rules"
                  className="text-xs text-muted-foreground"
                >
                  Al cambiar tu contraseña cerraremos automáticamente otras
                  sesiones abiertas. Usa mínimo 8 caracteres con al menos 1
                  letra y 1 número.
                </p>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-curr-pass">
                      Contraseña actual
                    </Label>
                    <PasswordField
                      id="profile-curr-pass"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        if (passwordFieldErrors.currentPassword) {
                          setPasswordFieldErrors((prev) => ({
                            ...prev,
                            currentPassword: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(passwordFieldErrors.currentPassword)}
                      aria-describedby={
                        passwordFieldErrors.currentPassword
                          ? 'profile-curr-pass-error'
                          : undefined
                      }
                    />
                    {passwordFieldErrors.currentPassword ? (
                      <p
                        id="profile-curr-pass-error"
                        className="text-xs text-destructive"
                      >
                        {passwordFieldErrors.currentPassword}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-new-pass">Nueva contraseña</Label>
                    <PasswordField
                      id="profile-new-pass"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (passwordFieldErrors.newPassword) {
                          setPasswordFieldErrors((prev) => ({
                            ...prev,
                            newPassword: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(passwordFieldErrors.newPassword)}
                      aria-describedby={
                        passwordFieldErrors.newPassword
                          ? 'profile-new-pass-error'
                          : 'profile-pass-rules'
                      }
                    />
                    {passwordFieldErrors.newPassword ? (
                      <p
                        id="profile-new-pass-error"
                        className="text-xs text-destructive"
                      >
                        {passwordFieldErrors.newPassword}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-conf-pass">Confirmar nueva</Label>
                    <PasswordField
                      id="profile-conf-pass"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (passwordFieldErrors.confirmPassword) {
                          setPasswordFieldErrors((prev) => ({
                            ...prev,
                            confirmPassword: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(passwordFieldErrors.confirmPassword)}
                      aria-describedby={
                        passwordFieldErrors.confirmPassword
                          ? 'profile-conf-pass-error'
                          : undefined
                      }
                    />
                    {passwordFieldErrors.confirmPassword ? (
                      <p
                        id="profile-conf-pass-error"
                        className="text-xs text-destructive"
                      >
                        {passwordFieldErrors.confirmPassword}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    variant="secondary"
                    isLoading={savingPassword}
                    className="w-full md:w-auto"
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    Actualizar Contraseña
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
