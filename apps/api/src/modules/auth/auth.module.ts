import { Module } from '@nestjs/common';
import {
  ChangeInitialPasswordUseCasePort,
  LoginUseCasePort,
  LogoutUseCasePort,
  RefreshSessionUseCasePort,
} from './application/ports/in/auth.use-cases.port';
import { SessionRevocationPort } from './application/ports/in/session-revocation.port';
import { AuthUserReaderPort } from './application/ports/out/auth-user-reader.port';
import { RefreshTokenRepositoryPort } from './application/ports/out/refresh-token-repository.port';
import { TokenServicePort } from './application/ports/out/token-service.port';
import { AuthSessionIssuer } from './application/use-cases/auth-session-issuer';
import { ChangeInitialPasswordUseCase } from './application/use-cases/change-initial-password.use-case';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from './application/use-cases/refresh-session.use-case';
import { SessionRevocationUseCase } from './application/use-cases/session-revocation.use-case';
import { AuthController } from './infrastructure/http/auth.controller';
import { JwtAuthGuard } from './infrastructure/http/jwt-auth.guard';
import { RolesGuard } from './infrastructure/http/roles.guard';
import { DrizzleAuthUserReaderAdapter } from './infrastructure/persistence/drizzle-auth-user-reader.adapter';
import { DrizzleRefreshTokenRepository } from './infrastructure/persistence/drizzle-refresh-token.repository';
import { JoseTokenServiceAdapter } from './infrastructure/security/jose-token-service.adapter';

@Module({
  controllers: [AuthController],
  providers: [
    AuthSessionIssuer,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: TokenServicePort,
      useClass: JoseTokenServiceAdapter,
    },
    {
      provide: AuthUserReaderPort,
      useClass: DrizzleAuthUserReaderAdapter,
    },
    {
      provide: RefreshTokenRepositoryPort,
      useClass: DrizzleRefreshTokenRepository,
    },
    {
      provide: LoginUseCasePort,
      useClass: LoginUseCase,
    },
    {
      provide: RefreshSessionUseCasePort,
      useClass: RefreshSessionUseCase,
    },
    {
      provide: LogoutUseCasePort,
      useClass: LogoutUseCase,
    },
    {
      provide: ChangeInitialPasswordUseCasePort,
      useClass: ChangeInitialPasswordUseCase,
    },
    {
      provide: SessionRevocationPort,
      useClass: SessionRevocationUseCase,
    },
  ],
  exports: [
    JwtAuthGuard,
    RolesGuard,
    SessionRevocationPort,
    TokenServicePort,
    AuthUserReaderPort,
  ],
})
export class AuthModule {}
