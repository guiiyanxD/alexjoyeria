'use client';

import {
  createStaffSchema,
  resetStaffPasswordSchema,
  type PaginationMeta,
  type StaffMemberDto,
  type StaffStatusFilter,
  type UserRole,
} from '@alex-joyeria/shared-schemas';
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { getInitials, getMediaUrl } from '@/lib/utils';

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const randomBytes = new Uint32Array(8);
  globalThis.crypto.getRandomValues(randomBytes);
  let result = 'Aj';
  for (let i = 0; i < 8; i += 1) {
    result += chars.charAt((randomBytes[i] ?? 0) % chars.length);
  }
  return `${result}9`;
}

interface StaffManagerProps {
  initialAction?: string | null;
  navigationSlot?: ReactNode;
}

export function StaffManager({
  initialAction,
  navigationSlot,
}: StaffManagerProps) {
  const { user: currentUser } = useAuth();
  const [staff, setStaff] = useState<StaffMemberDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'' | UserRole>('');
  const [statusFilter, setStatusFilter] = useState<StaffStatusFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('SELLER');
  const [initialPassword, setInitialPassword] = useState('');
  const [copiedPass, setCopiedPass] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<StaffMemberDto | null>(null);
  const [toggling, setToggling] = useState(false);

  const [resetTarget, setResetTarget] = useState<StaffMemberDto | null>(null);
  const [tempPassword, setTempPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const quickOpenedRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        page: '1',
        limit: '50',
        status: statusFilter,
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (roleFilter) params.set('role', roleFilter);

      const res = await apiRequest<StaffMemberDto[]>(
        `/staff?${params.toString()}`,
      );
      setStaff(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible cargar el personal',
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const openCreateSheet = useCallback(() => {
    setNewEmail('');
    setNewFullName('');
    setNewPhone('');
    setNewRole('SELLER');
    setInitialPassword(generateTempPassword());
    setCreateError(null);
    setCopiedPass(false);
    setCreateOpen(true);
  }, []);

  useEffect(() => {
    if (initialAction === 'create' && !quickOpenedRef.current) {
      quickOpenedRef.current = true;
      openCreateSheet();
    }
  }, [initialAction, openCreateSheet]);

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(initialPassword);
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setActionError(null);
    setFeedbackMsg(null);
    const parsed = createStaffSchema.safeParse({
      email: newEmail,
      fullName: newFullName,
      phone: newPhone.trim() ? newPhone.trim() : null,
      role: newRole,
      initialPassword,
    });
    if (!parsed.success) {
      setCreateError(parsed.error.issues[0]?.message ?? 'Datos inválidos');
      return;
    }

    setCreating(true);
    try {
      await apiRequest<StaffMemberDto>('/staff', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setCreateOpen(false);
      setFeedbackMsg(
        `Usuario ${parsed.data.fullName} creado. Deberá cambiar su contraseña al ingresar.`,
      );
      await loadStaff();
    } catch (error) {
      setCreateError(
        error instanceof ApiClientError
          ? error.message
          : 'No fue posible crear el usuario',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    const nextIsActive = !toggleTarget.isActive;
    setActionError(null);
    setFeedbackMsg(null);
    setToggling(true);
    try {
      await apiRequest<StaffMemberDto>(`/staff/${toggleTarget.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextIsActive }),
      });
      setToggleTarget(null);
      setFeedbackMsg(
        nextIsActive
          ? `Acceso activado para ${toggleTarget.fullName}.`
          : `Acceso restringido de inmediato para ${toggleTarget.fullName}.`,
      );
      await loadStaff();
    } catch (error) {
      setActionError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo cambiar el estado del usuario',
      );
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const openResetDialog = (member: StaffMemberDto) => {
    setResetTarget(member);
    setTempPassword(generateTempPassword());
    setResetError(null);
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    setActionError(null);
    setFeedbackMsg(null);

    const parsed = resetStaffPasswordSchema.safeParse({
      temporaryPassword: tempPassword,
    });
    if (!parsed.success) {
      setResetError(parsed.error.issues[0]?.message ?? 'Contraseña inválida');
      return;
    }

    setResetting(true);
    try {
      await apiRequest<StaffMemberDto>(
        `/staff/${resetTarget.id}/reset-password`,
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        },
      );
      setFeedbackMsg(
        `Contraseña temporal actualizada para ${resetTarget.fullName}.`,
      );
      setResetTarget(null);
      await loadStaff();
    } catch (error) {
      setResetError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo restablecer la contraseña',
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Gestión de Personal
            </h1>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              {loading || loadError
                ? 'Control de roles, activación inmediata y contraseñas'
                : `${meta.total} ${meta.total === 1 ? 'miembro registrado' : 'miembros registrados'} · Control de roles, activación y contraseñas`}
            </p>
          </div>
          <div className="shrink-0">
            <Button
              type="button"
              onClick={openCreateSheet}
              className="min-h-[44px] w-full sm:min-h-[40px] sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo Miembro
            </Button>
          </div>
        </div>
        {navigationSlot}
      </div>

      {feedbackMsg ? (
        <Alert tone="success" title="Operación completada">
          {feedbackMsg}
        </Alert>
      ) : null}

      {actionError ? (
        <Alert tone="error" title="Error en gestión de personal">
          {actionError}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3.5 shadow-subtle sm:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Buscar personal por nombre o correo"
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Filtrar por rol"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as '' | UserRole)}
        >
          <option value="">Todos los roles</option>
          <option value="ADMIN">Administrador</option>
          <option value="SELLER">Vendedor</option>
        </Select>
        <Select
          aria-label="Filtrar por estado"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StaffStatusFilter)}
        >
          <option value="ALL">Todos los estados</option>
          <option value="ACTIVE">Activos</option>
          <option value="INACTIVE">Inactivos</option>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : loadError ? (
        <Alert tone="error" title="No se pudo cargar el personal">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[44px] sm:min-h-[36px]"
              onClick={() => void loadStaff()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : staff.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <Users className="mb-3 h-8 w-8 text-brand-gold" aria-hidden="true" />
          <p className="text-sm font-semibold text-foreground">
            No se encontraron miembros del personal
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Registra a tus vendedores o administradores para asignarles acceso.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {debouncedSearch || roleFilter || statusFilter !== 'ALL' ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="min-h-[44px] sm:min-h-[36px]"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setRoleFilter('');
                  setStatusFilter('ALL');
                }}
              >
                Limpiar filtros
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              className="min-h-[44px] sm:min-h-[36px]"
              onClick={openCreateSheet}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo Miembro
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-subtle md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Personal</th>
                    <th className="px-4 py-3">Correo (Inmutable)</th>
                    <th className="px-4 py-3">Rol</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {staff.map((member) => {
                    const avatarUrl = getMediaUrl(member.avatarPath);
                    const isSelf = member.id === currentUser?.id;
                    return (
                      <tr key={member.id} className="hover:bg-surface-subtle/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {avatarUrl ? (
                              <img
                                src={avatarUrl}
                                alt={member.fullName}
                                className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-surface text-xs font-semibold text-accent-foreground">
                                {getInitials(member.fullName)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-foreground">
                                {member.fullName}{' '}
                                {isSelf ? (
                                  <span className="text-xs text-muted-foreground">
                                    (Tú)
                                  </span>
                                ) : null}
                              </p>
                              {member.phone ? (
                                <p className="text-xs text-muted-foreground tabular-nums">
                                  {member.phone}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {member.email}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={member.role === 'ADMIN' ? 'gold' : 'neutral'}>
                            {member.role === 'ADMIN'
                              ? 'Administrador'
                              : 'Vendedor'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              tone={member.isActive ? 'success' : 'destructive'}
                            >
                              {member.isActive ? 'Activo' : 'Desactivado'}
                            </Badge>
                            {member.mustChangePassword ? (
                              <Badge tone="warning">Clave inicial</Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => openResetDialog(member)}
                            >
                              <KeyRound
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Reset Clave
                            </Button>
                            <Button
                              type="button"
                              variant={member.isActive ? 'ghost' : 'outlineGold'}
                              size="sm"
                              disabled={isSelf}
                              onClick={() => setToggleTarget(member)}
                              title={
                                isSelf
                                  ? 'No puedes desactivar tu propia cuenta'
                                  : undefined
                              }
                            >
                              {member.isActive ? (
                                <>
                                  <UserX
                                    className="h-3.5 w-3.5 text-destructive"
                                    aria-hidden="true"
                                  />
                                  Desactivar
                                </>
                              ) : (
                                <>
                                  <UserCheck
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Activar
                                </>
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {staff.map((member) => {
              const isSelf = member.id === currentUser?.id;
              return (
                <div
                  key={member.id}
                  className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-subtle"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">
                        {member.fullName} {isSelf ? '(Tú)' : ''}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.email}
                      </p>
                      {member.phone ? (
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {member.phone}
                        </p>
                      ) : null}
                    </div>
                    <Badge
                      tone={member.isActive ? 'success' : 'destructive'}
                      className="shrink-0"
                    >
                      {member.isActive ? 'Activo' : 'Desactivado'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={member.role === 'ADMIN' ? 'gold' : 'neutral'}>
                      {member.role === 'ADMIN' ? 'Administrador' : 'Vendedor'}
                    </Badge>
                    {member.mustChangePassword ? (
                      <Badge tone="warning">Clave inicial</Badge>
                    ) : null}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-[44px] flex-1"
                      onClick={() => openResetDialog(member)}
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset Clave
                    </Button>
                    <Button
                      type="button"
                      variant={member.isActive ? 'ghost' : 'outlineGold'}
                      size="sm"
                      className="min-h-[44px] flex-1"
                      disabled={isSelf}
                      onClick={() => setToggleTarget(member)}
                    >
                      {member.isActive ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Sheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrar Miembro del Personal"
        subtitle="El email será inmutable y el usuario cambiará su clave al ingresar"
      >
        <form onSubmit={(e) => void handleCreateSubmit(e)} className="space-y-4">
          {createError ? <Alert tone="error">{createError}</Alert> : null}

          <div className="space-y-1.5">
            <Label htmlFor="staff-email">Correo electrónico</Label>
            <Input
              id="staff-email"
              type="email"
              required
              aria-invalid={Boolean(createError)}
              placeholder="vendedor@alexjoyeria.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staff-fullname">Nombre completo</Label>
            <Input
              id="staff-fullname"
              required
              aria-invalid={Boolean(createError)}
              placeholder="Ej. Lucía Mendoza"
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="staff-phone">Teléfono (opcional)</Label>
              <Input
                id="staff-phone"
                placeholder="+591 70000000"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="staff-role">Rol de acceso</Label>
              <Select
                id="staff-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
              >
                <option value="SELLER">Vendedor</option>
                <option value="ADMIN">Administrador</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="staff-initial-pass">Contraseña inicial</Label>
              <button
                type="button"
                onClick={() => setInitialPassword(generateTempPassword())}
                className="inline-flex min-h-[44px] items-center rounded px-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold sm:min-h-[32px]"
              >
                Generar otra
              </button>
            </div>
            <div className="flex gap-2">
              <Input
                id="staff-initial-pass"
                required
                aria-invalid={Boolean(createError)}
                value={initialPassword}
                onChange={(e) => setInitialPassword(e.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="min-h-[44px] min-w-[44px] shrink-0 sm:min-h-[40px] sm:min-w-[40px]"
                onClick={() => void handleCopyPassword()}
                aria-label="Copiar contraseña inicial"
              >
                {copiedPass ? (
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Comparte esta contraseña de forma segura; el sistema exigirá
              cambiarla en el primer inicio de sesión.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              className="min-h-[44px] sm:min-h-[40px]"
              onClick={() => setCreateOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              isLoading={creating}
              className="min-h-[44px] sm:min-h-[40px]"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Crear Usuario
            </Button>
          </div>
        </form>
      </Sheet>

      <Dialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        title={
          toggleTarget?.isActive
            ? 'Desactivar acceso de usuario'
            : 'Reactivar acceso de usuario'
        }
      >
        {toggleTarget ? (
          <div className="space-y-4">
            <Alert tone={toggleTarget.isActive ? 'warning' : 'info'}>
              <div className="flex items-start gap-2">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {toggleTarget.isActive
                    ? `Al desactivar a ${toggleTarget.fullName}, todas sus sesiones abiertas se revocarán de inmediato y no podrá iniciar sesión.`
                    : `Al reactivar a ${toggleTarget.fullName}, podrá volver a iniciar sesión con sus credenciales.`}
                </span>
              </div>
            </Alert>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                className="min-h-[44px] sm:min-h-[40px]"
                onClick={() => setToggleTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant={toggleTarget.isActive ? 'destructive' : 'primary'}
                isLoading={toggling}
                className="min-h-[44px] sm:min-h-[40px]"
                onClick={() => void handleConfirmToggle()}
              >
                {toggleTarget.isActive ? 'Desactivar ahora' : 'Activar acceso'}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Restablecer Contraseña Temporal"
        description={
          resetTarget
            ? `Usuario: ${resetTarget.fullName} (${resetTarget.email})`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleResetSubmit(e)} className="space-y-4">
          {resetError ? <Alert tone="error">{resetError}</Alert> : null}
          <div className="space-y-1.5">
            <Label htmlFor="reset-temp-pass">Nueva contraseña temporal</Label>
            <Input
              id="reset-temp-pass"
              required
              aria-invalid={Boolean(resetError)}
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Se cerrarán sus sesiones activas y deberá elegir una contraseña
              propia al volver a entrar.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              className="min-h-[44px] sm:min-h-[40px]"
              onClick={() => setResetTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              isLoading={resetting}
              className="min-h-[44px] sm:min-h-[40px]"
            >
              Confirmar Restablecimiento
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
