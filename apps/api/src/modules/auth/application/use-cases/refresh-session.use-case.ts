import { Injectable } from '@nestjs/common';
import { UnauthorizedDomainException } from '../../../../common/domain/domain.exception';
import {
  AuthTokenBundle,
  RefreshSessionUseCasePort,
} from '../ports/in/auth.use-cases.port';
import { AuthUserReaderPort } from '../ports/out/auth-user-reader.port';
import { RefreshTokenRepositoryPort } from '../ports/out/refresh-token-repository.port';
import { TokenServicePort } from '../ports/out/token-service.port';
import { AuthSessionIssuer } from './auth-session-issuer';

@Injectable()
export class RefreshSessionUseCase extends RefreshSessionUseCasePort {
  constructor(
    private readonly tokenService: TokenServicePort,
    private readonly refreshTokenRepo: RefreshTokenRepositoryPort,
    private readonly authUserReader: AuthUserReaderPort,
    private readonly sessionIssuer: AuthSessionIssuer,
  ) {
    super();
  }

  async execute(rawRefreshToken: string): Promise<AuthTokenBundle> {
    if (!rawRefreshToken) {
      throw new UnauthorizedDomainException(
        'Sesión expirada o inexistente',
        'REFRESH_TOKEN_MISSING',
      );
    }

    const tokenHash = this.tokenService.hashRefreshToken(rawRefreshToken);
    const existing = await this.refreshTokenRepo.findByTokenHash(tokenHash);
    if (!existing) {
      throw new UnauthorizedDomainException(
        'Sesión inválida',
        'INVALID_REFRESH_TOKEN',
      );
    }

    const now = new Date();
    if (existing.isRevoked()) {
      await this.refreshTokenRepo.revokeFamily(existing.familyId, now);
      throw new UnauthorizedDomainException(
        'Se detectó reutilización de sesión. Inicia sesión nuevamente.',
        'REFRESH_TOKEN_REUSED',
      );
    }

    if (existing.isExpired(now)) {
      await this.refreshTokenRepo.revokeById(existing.id, now);
      throw new UnauthorizedDomainException(
        'Tu sesión ha expirado. Inicia sesión nuevamente.',
        'REFRESH_TOKEN_EXPIRED',
      );
    }

    const user = await this.authUserReader.findById(existing.userId);
    if (!user || !user.isActive) {
      await this.refreshTokenRepo.revokeAllForUser(existing.userId, now);
      throw new UnauthorizedDomainException(
        'Tu cuenta se encuentra desactivada.',
        'USER_INACTIVE',
      );
    }

    const claimed = await this.refreshTokenRepo.revokeById(existing.id, now);
    if (!claimed) {
      await this.refreshTokenRepo.revokeFamily(existing.familyId, now);
      throw new UnauthorizedDomainException(
        'Se detectó reutilización de sesión. Inicia sesión nuevamente.',
        'REFRESH_TOKEN_REUSED',
      );
    }
    return this.sessionIssuer.issueBundle(user, existing.familyId);
  }
}
