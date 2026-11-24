import { Injectable } from '@nestjs/common';
import { UnauthorizedDomainException } from '../../../../common/domain/domain.exception';
import { AuthTokenBundle } from '../ports/in/auth.use-cases.port';
import { SessionRevocationPort } from '../ports/in/session-revocation.port';
import { AuthUserReaderPort } from '../ports/out/auth-user-reader.port';
import { RefreshTokenRepositoryPort } from '../ports/out/refresh-token-repository.port';
import { AuthSessionIssuer } from './auth-session-issuer';

@Injectable()
export class SessionRevocationUseCase extends SessionRevocationPort {
  constructor(
    private readonly authUserReader: AuthUserReaderPort,
    private readonly refreshTokenRepo: RefreshTokenRepositoryPort,
    private readonly sessionIssuer: AuthSessionIssuer,
  ) {
    super();
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.authUserReader.incrementTokenVersion(userId);
    await this.refreshTokenRepo.revokeAllForUser(userId, new Date());
  }

  async rotateAllUserSessions(userId: string): Promise<AuthTokenBundle> {
    await this.revokeAllUserSessions(userId);
    const updatedUser = await this.authUserReader.findById(userId);
    if (!updatedUser || !updatedUser.isActive) {
      throw new UnauthorizedDomainException('Usuario no autorizado');
    }
    return this.sessionIssuer.issueBundle(updatedUser);
  }
}
