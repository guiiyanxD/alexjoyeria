import { Injectable } from '@nestjs/common';
import { UserRole } from '@alex-joyeria/shared-schemas';
import { eq, sql } from 'drizzle-orm';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import { users, UserRow } from '../../../../infrastructure/database/schema';
import {
  AuthUserReaderPort,
  AuthUserRecord,
} from '../../application/ports/out/auth-user-reader.port';

function mapUserRow(row: UserRow): AuthUserRecord {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    fullName: row.fullName,
    phone: row.phone,
    avatarPath: row.avatarPath,
    role: row.role as UserRole,
    isActive: row.isActive,
    mustChangePassword: row.mustChangePassword,
    tokenVersion: row.tokenVersion,
  };
}

@Injectable()
export class DrizzleAuthUserReaderAdapter extends AuthUserReaderPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async findByEmail(email: string): Promise<AuthUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const [row] = await this.drizzle.db
      .select()
      .from(users)
      .where(sql`LOWER(${users.email}) = ${normalized}`)
      .limit(1);

    return row ? mapUserRow(row) : null;
  }

  async findById(id: string): Promise<AuthUserRecord | null> {
    const [row] = await this.drizzle.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row ? mapUserRow(row) : null;
  }

  async completeInitialPasswordChange(
    userId: string,
    newPasswordHash: string,
  ): Promise<AuthUserRecord> {
    const [updated] = await this.drizzle.db
      .update(users)
      .set({
        passwordHash: newPasswordHash,
        mustChangePassword: false,
        tokenVersion: sql`${users.tokenVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Usuario no encontrado');
    }

    return mapUserRow(updated);
  }

  async incrementTokenVersion(userId: string): Promise<void> {
    await this.drizzle.db
      .update(users)
      .set({
        tokenVersion: sql`${users.tokenVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }
}
