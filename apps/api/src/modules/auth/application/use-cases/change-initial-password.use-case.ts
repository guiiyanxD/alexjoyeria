import { Injectable } from '@nestjs/common';
import { PasswordHasherPort } from '../../../../common/application/ports/password-hasher.port';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../../../common/domain/domain.exception';
import {
  AuthTokenBundle,
  ChangeInitialPasswordUseCasePort,
} from '../ports/in/auth.use-cases.port';
import { AuthUserReaderPort } from '../ports/out/auth-user-reader.port';
import { RefreshTokenRepositoryPort } from '../ports/out/refresh-token-repository.port';
import { AuthSessionIssuer } from './auth-session-issuer';

@Injectable()
export class ChangeInitialPasswordUseCase extends ChangeInitialPasswordUseCasePort {
  constructor(
    private readonly authUserReader: AuthUserReaderPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly refreshTokenRepo: RefreshTokenRepositoryPort,
    private readonly sessionIssuer: AuthSessionIssuer,
  ) {
    super();
  }

  async execute(
    userId: string,
    newPassword: string,
  ): Promise<AuthTokenBundle> {
    const user = await this.authUserReader.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedDomainException(
        'Usuario no autorizado o desactivado',
        'USER_INACTIVE',
      );
    }

    if (!user.mustChangePassword) {
      throw new ForbiddenDomainException(
        'El cambio inicial de contraseña ya fue completado',
        'INITIAL_PASSWORD_ALREADY_CHANGED',
      );
    }

    const newHash = await this.passwordHasher.hash(newPassword);
    const updatedUser =
      await this.authUserReader.completeInitialPasswordChange(userId, newHash);

    await this.refreshTokenRepo.revokeAllForUser(userId, new Date());
    return this.sessionIssuer.issueBundle(updatedUser);
  }
}
