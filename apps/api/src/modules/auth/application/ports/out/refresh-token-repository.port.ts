import { RefreshTokenEntity } from '../../../domain/entities/refresh-token.entity';

export interface CreateRefreshTokenInput {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
}

export abstract class RefreshTokenRepositoryPort {
  abstract create(input: CreateRefreshTokenInput): Promise<void>;
  abstract findByTokenHash(
    tokenHash: string,
  ): Promise<RefreshTokenEntity | null>;
  abstract revokeById(id: string, revokedAt: Date): Promise<boolean>;
  abstract revokeFamily(familyId: string, revokedAt: Date): Promise<void>;
  abstract revokeAllForUser(userId: string, revokedAt: Date): Promise<void>;
}
