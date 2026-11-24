import { Injectable } from '@nestjs/common';
import { AuthUserDto } from '@alex-joyeria/shared-schemas';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { AuthTokenBundle } from '../ports/in/auth.use-cases.port';
import { AuthUserRecord } from '../ports/out/auth-user-reader.port';
import { RefreshTokenRepositoryPort } from '../ports/out/refresh-token-repository.port';
import { TokenServicePort } from '../ports/out/token-service.port';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function toAuthUserDto(record: AuthUserRecord): AuthUserDto {
  return {
    id: record.id,
    email: record.email,
    fullName: record.fullName,
    phone: record.phone,
    avatarPath: record.avatarPath,
    role: record.role,
    isActive: record.isActive,
    mustChangePassword: record.mustChangePassword,
  };
}

@Injectable()
export class AuthSessionIssuer {
  constructor(
    private readonly tokenService: TokenServicePort,
    private readonly refreshTokenRepo: RefreshTokenRepositoryPort,
  ) {}

  async issueBundle(
    user: AuthUserRecord,
    familyId?: string,
  ): Promise<AuthTokenBundle> {
    const rawRefreshToken = this.tokenService.generateOpaqueRefreshToken();
    const tokenHash = this.tokenService.hashRefreshToken(rawRefreshToken);

    await this.refreshTokenRepo.create({
      id: generateUuidV7(),
      userId: user.id,
      familyId: familyId ?? generateUuidV7(),
      tokenHash,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    const accessToken = await this.tokenService.signAccessToken({
      sub: user.id,
      role: user.role,
      tv: user.tokenVersion,
      mcp: user.mustChangePassword,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: toAuthUserDto(user),
    };
  }
}
