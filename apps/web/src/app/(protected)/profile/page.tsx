'use client';

import {
  updateOwnProfileSchema,
  type StaffMemberDto,
} from '@alex-joyeria/shared-schemas';
import { Camera, Lock, Save } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { getInitials, getMediaUrl } from '@/lib/utils';

export default function ProfilePage() {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState<StaffMemberDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<StaffMemberDto>('/profile');
      setProfile(res.data);
      setFullName(res.data.fullName);
      setPhone(res.data.phone ?? '');
    } catch (error) {
      setErrorMsg(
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
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('La imagen supera el límite de 5 MB');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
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
      setSuccessMsg('Fotografía de perfil actualizada.');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo actualizar la fotografía',
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload: Record<string, unknown> = {
      fullName,
      phone: phone.trim() ? phone.trim() : null,
    };

    if (currentPassword || newPassword || confirmPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
      payload.confirmPassword = confirmPassword;
    }

    const parsed = updateOwnProfileSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? 'Verifica los campos del perfil',
      );
      return;
    }

    setSaving(true);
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
      setSuccessMsg('Tu perfil fue actualizado correctamente.');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible actualizar tu perfil',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-72 w-full" />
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
          Administra tus datos personales y contraseña de acceso
        </p>
      </div>

      {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}
      {successMsg ? <Alert tone="success">{successMsg}</Alert> : null}

      {profile ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={profile.fullName}
                    className="h-20 w-20 rounded-full object-cover border-2 border-brand-gold/50"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-brand-gold/40 bg-accent-surface text-xl font-bold text-accent-foreground">
                    {getInitials(profile.fullName)}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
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

              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-card focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-gold focus-within:ring-offset-2 focus-within:ring-offset-background">
                <Camera className="h-4 w-4 text-primary" />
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-foreground">
                Información Personal y Seguridad
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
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
                      className="pr-9"
                    />
                    <Lock
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Por trazabilidad de auditoría, el correo de acceso no puede
                    modificarse.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-fullname">Nombre completo</Label>
                    <Input
                      id="profile-fullname"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-phone">Teléfono (opcional)</Label>
                    <Input
                      id="profile-phone"
                      placeholder="+591 70000000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t border-border pt-5">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Cambiar contraseña (opcional)
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Deja estos campos vacíos si deseas mantener tu contraseña
                      actual.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="profile-curr-pass">
                        Contraseña actual
                      </Label>
                      <Input
                        id="profile-curr-pass"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="profile-new-pass">Nueva contraseña</Label>
                      <Input
                        id="profile-new-pass"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="profile-conf-pass">
                        Confirmar nueva
                      </Label>
                      <Input
                        id="profile-conf-pass"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" isLoading={saving}>
                    <Save className="h-4 w-4" />
                    Guardar Cambios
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
