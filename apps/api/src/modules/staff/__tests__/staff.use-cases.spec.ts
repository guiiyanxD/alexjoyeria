import { StaffQueryInput } from '@alex-joyeria/shared-schemas';
import { MediaFolder, MediaStoragePort, SaveImageInput } from '../../../common/application/ports/media-storage.port';
import { PasswordHasherPort } from '../../../common/application/ports/password-hasher.port';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../../common/domain/domain.exception';
import { AuthTokenBundle } from '../../auth/application/ports/in/auth.use-cases.port';
import { SessionRevocationPort } from '../../auth/application/ports/in/session-revocation.port';
import {
  CreateStaffRecordInput,
  PaginatedStaffRecords,
  StaffRepositoryPort,
  UpdateOwnProfileRecordInput,
} from '../application/ports/out/staff-repository.port';
import { CreateStaffUseCase } from '../application/use-cases/create-staff.use-case';
import {
  UpdateOwnAvatarUseCase,
  UpdateOwnProfileUseCase,
} from '../application/use-cases/profile.use-case';
import { ResetStaffPasswordUseCase } from '../application/use-cases/reset-staff-password.use-case';
import { ToggleStaffStatusUseCase } from '../application/use-cases/toggle-staff-status.use-case';
import { StaffUserEntity } from '../domain/entities/staff-user.entity';

class InMemoryStaffRepository extends StaffRepositoryPort {
  public records = new Map<string, StaffUserEntity>();

  async findPaginated(query: StaffQueryInput): Promise<PaginatedStaffRecords> {
    const all = Array.from(this.records.values());
    return { items: all.slice(0, query.limit), total: all.length };
  }

  async findById(id: string): Promise<StaffUserEntity | null> {
    return this.records.get(id) ?? null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const normalized = email.trim().toLowerCase();
    return Array.from(this.records.values()).some(
      (item) => item.email.toLowerCase() === normalized,
    );
  }

  async create(input: CreateStaffRecordInput): Promise<StaffUserEntity> {
    const entity = new StaffUserEntity({
      id: input.id,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      fullName: input.fullName,
      phone: input.phone,
      avatarPath: null,
      role: input.role,
      isActive: true,
      mustChangePassword: true,
      tokenVersion: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.records.set(entity.id, entity);
    return entity;
  }

  async updateActiveStatus(
    userId: string,
    isActive: boolean,
  ): Promise<StaffUserEntity> {
    const current = this.records.get(userId);
    if (!current) {
      throw new Error('Missing user');
    }
    const dto = current.toDto();
    const updated = new StaffUserEntity({
      ...dto,
      passwordHash: current.passwordHash,
      isActive,
      tokenVersion: 1,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(),
    });
    this.records.set(userId, updated);
    return updated;
  }

  async resetTemporaryPassword(
    userId: string,
    passwordHash: string,
  ): Promise<StaffUserEntity> {
    const current = this.records.get(userId);
    if (!current) {
      throw new Error('Missing user');
    }
    const dto = current.toDto();
    const updated = new StaffUserEntity({
      ...dto,
      passwordHash,
      mustChangePassword: true,
      tokenVersion: 2,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(),
    });
    this.records.set(userId, updated);
    return updated;
  }

  async updateOwnProfile(
    input: UpdateOwnProfileRecordInput,
  ): Promise<StaffUserEntity> {
    const current = this.records.get(input.userId);
    if (!current) {
      throw new Error('Missing user');
    }
    const dto = current.toDto();
    const updated = new StaffUserEntity({
      ...dto,
      fullName: input.fullName ?? dto.fullName,
      phone: input.phone !== undefined ? input.phone : dto.phone,
      passwordHash: input.newPasswordHash ?? current.passwordHash,
      tokenVersion: 1,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(),
    });
    this.records.set(input.userId, updated);
    return updated;
  }

  async updateAvatarPath(
    userId: string,
    avatarPath: string | null,
  ): Promise<StaffUserEntity> {
    const current = this.records.get(userId);
    if (!current) {
      throw new Error('Missing user');
    }
    const dto = current.toDto();
    const updated = new StaffUserEntity({
      ...dto,
      avatarPath,
      passwordHash: current.passwordHash,
      tokenVersion: 1,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(),
    });
    this.records.set(userId, updated);
    return updated;
  }
}

class SpySessionRevocation extends SessionRevocationPort {
  public revokedUserIds: string[] = [];
  public rotatedUserIds: string[] = [];

  async revokeAllUserSessions(userId: string): Promise<void> {
    this.revokedUserIds.push(userId);
  }

  async rotateAllUserSessions(userId: string): Promise<AuthTokenBundle> {
    this.rotatedUserIds.push(userId);
    return {
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
      user: {
        id: userId,
        email: 'admin@alexjoyeria.com',
        fullName: 'Alex Actualizado',
        phone: '+591 71234567',
        avatarPath: null,
        role: 'ADMIN',
        isActive: true,
        mustChangePassword: false,
      },
    };
  }
}

class FakePasswordHasher extends PasswordHasherPort {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }
  async verify(hash: string, plain: string): Promise<boolean> {
    return hash === `hashed:${plain}`;
  }
}

class FakeMediaStorage extends MediaStoragePort {
  public deleted: string[] = [];

  async saveImage(_input: SaveImageInput): Promise<string> {
    return 'avatars/01936b8e-7c3a-7000-8000-000000000099.webp';
  }
  async deleteImage(relativePath: string): Promise<void> {
    this.deleted.push(relativePath);
  }
  async getImageBuffer(
    _folder: MediaFolder,
    _filename: string,
  ): Promise<Buffer> {
    return Buffer.alloc(0);
  }
}

describe('Staff & Profile Use Cases', () => {
  let repo: InMemoryStaffRepository;
  let revocation: SpySessionRevocation;
  let hasher: FakePasswordHasher;

  beforeEach(() => {
    repo = new InMemoryStaffRepository();
    revocation = new SpySessionRevocation();
    hasher = new FakePasswordHasher();

    repo.records.set(
      'admin-1',
      new StaffUserEntity({
        id: 'admin-1',
        email: 'admin@alexjoyeria.com',
        passwordHash: 'hashed:Admin123',
        fullName: 'Alex Admin',
        phone: null,
        avatarPath: 'avatars/old.webp',
        role: 'ADMIN',
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    repo.records.set(
      'seller-1',
      new StaffUserEntity({
        id: 'seller-1',
        email: 'vendedor@alexjoyeria.com',
        passwordHash: 'hashed:Seller123',
        fullName: 'María Vendedora',
        phone: null,
        avatarPath: null,
        role: 'SELLER',
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
  });

  it('creates staff member with mustChangePassword=true and prevents duplicate email', async () => {
    const createUseCase = new CreateStaffUseCase(repo, hasher);
    const created = await createUseCase.execute({
      email: 'nuevo@alexjoyeria.com',
      fullName: 'Carlos Nuevo',
      role: 'SELLER',
      initialPassword: 'TempPassword1',
    });

    expect(created.mustChangePassword).toBe(true);
    expect(created.isActive).toBe(true);

    await expect(
      createUseCase.execute({
        email: 'NUEVO@alexjoyeria.com',
        fullName: 'Duplicado',
        role: 'SELLER',
        initialPassword: 'TempPassword1',
      }),
    ).rejects.toThrow(ConflictDomainException);
  });

  it('prevents admin self-deactivation and revokes sessions immediately when deactivating staff', async () => {
    const toggle = new ToggleStaffStatusUseCase(repo, revocation);

    await expect(
      toggle.execute('admin-1', 'admin-1', { isActive: false }),
    ).rejects.toThrow(ForbiddenDomainException);

    const disabled = await toggle.execute('admin-1', 'seller-1', {
      isActive: false,
    });
    expect(disabled.isActive).toBe(false);
    expect(revocation.revokedUserIds).toEqual(['seller-1']);
  });

  it('resets temporary password, sets mustChangePassword=true and revokes sessions', async () => {
    const reset = new ResetStaffPasswordUseCase(repo, hasher, revocation);
    const updated = await reset.execute('seller-1', {
      temporaryPassword: 'ResetTemp99',
    });

    expect(updated.mustChangePassword).toBe(true);
    expect(revocation.revokedUserIds).toEqual(['seller-1']);
  });

  it('updates own profile password only after verifying currentPassword, rotates sessions and rotates avatar', async () => {
    const updateProfile = new UpdateOwnProfileUseCase(repo, hasher, revocation);
    await expect(
      updateProfile.execute('admin-1', {
        fullName: 'Alex Nuevo',
        currentPassword: 'WrongPassword1',
        newPassword: 'NewPassword2',
        confirmPassword: 'NewPassword2',
      }),
    ).rejects.toThrow(UnauthorizedDomainException);

    const updated = await updateProfile.execute('admin-1', {
      fullName: 'Alex Actualizado',
      phone: '+591 71234567',
      currentPassword: 'Admin123',
      newPassword: 'NewPassword2',
      confirmPassword: 'NewPassword2',
    });
    expect(updated.profile.fullName).toBe('Alex Actualizado');
    expect(updated.profile.phone).toBe('+591 71234567');
    expect(updated.profile.email).toBe('admin@alexjoyeria.com');
    expect(revocation.rotatedUserIds).toEqual(['admin-1']);

    // Partial password-only update preserves existing fullName and phone
    const passwordOnly = await updateProfile.execute('admin-1', {
      currentPassword: 'NewPassword2',
      newPassword: 'NewPassword3',
      confirmPassword: 'NewPassword3',
    });
    expect(passwordOnly.profile.fullName).toBe('Alex Actualizado');
    expect(passwordOnly.profile.phone).toBe('+591 71234567');
    expect(revocation.rotatedUserIds).toEqual(['admin-1', 'admin-1']);

    const storage = new FakeMediaStorage();
    const uploadAvatar = new UpdateOwnAvatarUseCase(repo, storage);
    const withAvatar = await uploadAvatar.execute(
      'admin-1',
      Buffer.from('fake'),
    );
    expect(withAvatar.avatarPath).toContain('avatars/');
    expect(storage.deleted).toEqual(['avatars/old.webp']);
  });
});
