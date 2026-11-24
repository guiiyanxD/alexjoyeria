import { Injectable } from '@nestjs/common';
import { LogoutUseCasePort } from '../ports/in/auth.use-cases.port';
import { RefreshTokenRepositoryPort } from '../ports/out/refresh-token-repository.port';
import { TokenServicePort } from '../ports/out/token-service.port';

@Injectable()
export class LogoutUseCase extends LogoutUseCasePort {
  constructor(
    private readonly tokenService: TokenServicePort,
    private readonly refreshTokenRepo: RefreshTokenRepositoryPort,
  ) {
    super();
  }

  async execute(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }
    const tokenHash = this.tokenService.hashRefreshToken(rawRefreshToken);
    const existing = await this.refreshTokenRepo.findByTokenHash(tokenHash);
    if (existing && !existing.isRevoked()) {
      await this.refreshTokenRepo.revokeFamily(existing.familyId, new Date());
    }
  }
}
