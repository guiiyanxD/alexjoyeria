import { PasswordHasherPort } from '../../../common/application/ports/password-hasher.port';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../../common/domain/domain.exception';
import {
  AuthUserReaderPort,
  AuthUserRecord,
} from '../application/ports/out/auth-user-reader.port';
import {
  CreateRefreshTokenInput,
  RefreshTokenRepositoryPort,
} from '../application/ports/out/refresh-token-repository.port';
import {
  AccessTokenPayload,
  TokenServicePort,
} from '../application/ports/out/token-service.port';
import { AuthSessionIssuer } from '../application/use-cases/auth-session-issuer';
import { ChangeInitialPasswordUseCase } from '../application/use-cases/change-initial-password.use-case';
import { LoginUseCase } from '../application/use-cases/login.use-case';
import { RefreshSessionUseCase } from '../application/use-cases/refresh-session.use-case';
import { RefreshTokenEntity } from '../domain/entities/refresh-token.entity';

class InMemoryAuthUserReader extends AuthUserReaderPort {
  public users = new Map<string, AuthUserRecord>();

  async findByEmail(email: string): Promise<AuthUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return user;
      }
    }
    return null;
  }

  async findById(id: string): Promise<AuthUserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async completeInitialPasswordChange(
    userId: string,
    newPasswordHash: string,
  ): Promise<AuthUserRecord> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    const updated: AuthUserRecord = {
      ...user,
      passwordHash: newPasswordHash,
      mustChangePassword: false,
      tokenVersion: user.tokenVersion + 1,
    };
    this.users.set(userId, updated);
    return updated;
  }

  async incrementTokenVersion(userId: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      this.users.set(userId, { ...user, tokenVersion: user.tokenVersion + 1 });
    }
  }
}

class InMemoryRefreshTokenRepository extends RefreshTokenRepositoryPort {
  public tokens = new Map<string, RefreshTokenEntity>();

  async create(input: CreateRefreshTokenInput): Promise<void> {
    this.tokens.set(
      input.id,
      new RefreshTokenEntity({
        id: input.id,
        userId: input.userId,
        familyId: input.familyId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        revokedAt: null,
        createdAt: new Date(),
      }),
    );
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenEntity | null> {
    for (const entity of this.tokens.values()) {
      if (entity.tokenHash === tokenHash) {
        return entity;
      }
    }
    return null;
  }

  async revokeById(id: string, revokedAt: Date): Promise<boolean> {
    const found = this.tokens.get(id);
    if (found && !found.isRevoked()) {
      this.tokens.set(
        id,
        new RefreshTokenEntity({
          id: found.id,
          userId: found.userId,
          familyId: found.familyId,
          tokenHash: found.tokenHash,
          expiresAt: found.expiresAt,
          revokedAt,
          createdAt: new Date(),
        }),
      );
      return true;
    }
    return false;
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    for (const [id, entity] of this.tokens.entries()) {
      if (entity.familyId === familyId && !entity.isRevoked()) {
        await this.revokeById(id, revokedAt);
      }
    }
  }

  async revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    for (const [id, entity] of this.tokens.entries()) {
      if (entity.userId === userId && !entity.isRevoked()) {
        await this.revokeById(id, revokedAt);
      }
    }
  }
}

class FakeTokenService extends TokenServicePort {
  private seq = 0;

  async signAccessToken(payload: AccessTokenPayload): Promise<string> {
    return `access:${payload.sub}:tv${payload.tv}:mcp${String(payload.mcp)}`;
  }

  async verifyAccessToken(): Promise<AccessTokenPayload | null> {
    return null;
  }

  generateOpaqueRefreshToken(): string {
    this.seq += 1;
    return `raw-refresh-${this.seq}`;
  }

  hashRefreshToken(rawToken: string): string {
    return `hash:${rawToken}`;
  }
}

class FakePasswordHasher extends PasswordHasherPort {
  async hash(plainPassword: string): Promise<string> {
    return `hashed:${plainPassword}`;
  }

  async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    return passwordHash === `hashed:${plainPassword}`;
  }
}

describe('Auth Use Cases', () => {
  let userReader: InMemoryAuthUserReader;
  let refreshRepo: InMemoryRefreshTokenRepository;
  let tokenService: FakeTokenService;
  let passwordHasher: FakePasswordHasher;
  let issuer: AuthSessionIssuer;

  beforeEach(() => {
    userReader = new InMemoryAuthUserReader();
    refreshRepo = new InMemoryRefreshTokenRepository();
    tokenService = new FakeTokenService();
    passwordHasher = new FakePasswordHasher();
    issuer = new AuthSessionIssuer(tokenService, refreshRepo);

    userReader.users.set('u1', {
      id: 'u1',
      email: 'seller@alexjoyeria.com',
      passwordHash: 'hashed:Secret123',
      fullName: 'Lucía Vendedora',
      phone: null,
      avatarPath: null,
      role: 'SELLER',
      isActive: true,
      mustChangePassword: true,
      tokenVersion: 1,
    });
  });

  it('logs in active user and rejects inactive user', async () => {
    const login = new LoginUseCase(userReader, passwordHasher, issuer);
    const bundle = await login.execute({
      email: 'seller@alexjoyeria.com',
      password: 'Secret123',
    });

    expect(bundle.user.mustChangePassword).toBe(true);
    expect(bundle.accessToken).toContain('u1');

    const existing = userReader.users.get('u1');
    if (existing) {
      userReader.users.set('u1', { ...existing, isActive: false });
    }

    await expect(
      login.execute({
        email: 'seller@alexjoyeria.com',
        password: 'Secret123',
      }),
    ).rejects.toThrow(UnauthorizedDomainException);
  });

  it('rotates refresh token and revokes entire family on reuse detection', async () => {
    const login = new LoginUseCase(userReader, passwordHasher, issuer);
    const refresh = new RefreshSessionUseCase(
      tokenService,
      refreshRepo,
      userReader,
      issuer,
    );

    const initial = await login.execute({
      email: 'seller@alexjoyeria.com',
      password: 'Secret123',
    });

    const rotated = await refresh.execute(initial.refreshToken);
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);

    // Reusing the already-rotated token must revoke the active rotated token too
    await expect(refresh.execute(initial.refreshToken)).rejects.toThrow(
      UnauthorizedDomainException,
    );
    await expect(refresh.execute(rotated.refreshToken)).rejects.toThrow(
      UnauthorizedDomainException,
    );
  });

  it('completes initial password change and increments token version', async () => {
    const changeInitial = new ChangeInitialPasswordUseCase(
      userReader,
      passwordHasher,
      refreshRepo,
      issuer,
    );

    const updated = await changeInitial.execute('u1', 'NewSecret99');
    expect(updated.user.mustChangePassword).toBe(false);
    expect(updated.accessToken).toContain(':tv2:mcpfalse');

    await expect(
      changeInitial.execute('u1', 'AttemptBypass1'),
    ).rejects.toThrow(ForbiddenDomainException);
  });
});
