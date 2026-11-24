import { Injectable } from '@nestjs/common';
import { SessionRevocationPort } from '../ports/in/session-revocation.port';
import { AuthUserReaderPort } from '../ports/out/auth-user-reader.port';
import { RefreshTokenRepositoryPort } from '../ports/out/refresh-token-repository.port';

@Injectable()
export class SessionRevocationUseCase extends SessionRevocationPort {
  constructor(
    private readonly authUserReader: AuthUserReaderPort,
    private readonly refreshTokenRepo: RefreshTokenRepositoryPort,
  ) {
    super();
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.authUserReader.incrementTokenVersion(userId);
    await this.refreshTokenRepo.revokeAllForUser(userId, new Date());
  }
}
