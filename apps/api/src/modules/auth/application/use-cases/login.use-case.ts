import { Injectable } from '@nestjs/common';
import { LoginInput } from '@alex-joyeria/shared-schemas';
import { PasswordHasherPort } from '../../../../common/application/ports/password-hasher.port';
import { UnauthorizedDomainException } from '../../../../common/domain/domain.exception';
import {
  AuthTokenBundle,
  LoginUseCasePort,
} from '../ports/in/auth.use-cases.port';
import { AuthUserReaderPort } from '../ports/out/auth-user-reader.port';
import { AuthSessionIssuer } from './auth-session-issuer';

@Injectable()
export class LoginUseCase extends LoginUseCasePort {
  constructor(
    private readonly authUserReader: AuthUserReaderPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly sessionIssuer: AuthSessionIssuer,
  ) {
    super();
  }

  async execute(input: LoginInput): Promise<AuthTokenBundle> {
    const user = await this.authUserReader.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedDomainException(
        'Credenciales inválidas',
        'INVALID_CREDENTIALS',
      );
    }

    const passwordValid = await this.passwordHasher.verify(
      user.passwordHash,
      input.password,
    );
    if (!passwordValid) {
      throw new UnauthorizedDomainException(
        'Credenciales inválidas',
        'INVALID_CREDENTIALS',
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedDomainException(
        'Tu cuenta se encuentra desactivada. Contacta al administrador.',
        'USER_INACTIVE',
      );
    }

    return this.sessionIssuer.issueBundle(user);
  }
}
