import { Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import { refreshTokens } from '../../../../infrastructure/database/schema';
import {
  CreateRefreshTokenInput,
  RefreshTokenRepositoryPort,
} from '../../application/ports/out/refresh-token-repository.port';
import { RefreshTokenEntity } from '../../domain/entities/refresh-token.entity';

@Injectable()
export class DrizzleRefreshTokenRepository extends RefreshTokenRepositoryPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async create(input: CreateRefreshTokenInput): Promise<void> {
    await this.drizzle.db.insert(refreshTokens).values({
      id: input.id,
      userId: input.userId,
      familyId: input.familyId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      revokedAt: null,
    });
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenEntity | null> {
    const [row] = await this.drizzle.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);

    if (!row) {
      return null;
    }

    return new RefreshTokenEntity({
      id: row.id,
      userId: row.userId,
      familyId: row.familyId,
      tokenHash: row.tokenHash,
      expiresAt: row.expiresAt,
      revokedAt: row.revokedAt,
      createdAt: row.createdAt,
    });
  }

  async revokeById(id: string, revokedAt: Date): Promise<boolean> {
    const updated = await this.drizzle.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });

    return updated.length > 0;
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    await this.drizzle.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(
        and(
          eq(refreshTokens.familyId, familyId),
          isNull(refreshTokens.revokedAt),
        ),
      );
  }

  async revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    await this.drizzle.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(
        and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)),
      );
  }
}
