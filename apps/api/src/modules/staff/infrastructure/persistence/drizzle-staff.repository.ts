import { Injectable } from '@nestjs/common';
import { StaffQueryInput, UserRole } from '@alex-joyeria/shared-schemas';
import { and, count, desc, eq, ilike, or, SQL, sql } from 'drizzle-orm';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import { UserRow, users } from '../../../../infrastructure/database/schema';
import {
  CreateStaffRecordInput,
  PaginatedStaffRecords,
  StaffRepositoryPort,
  UpdateOwnProfileRecordInput,
} from '../../application/ports/out/staff-repository.port';
import { StaffUserEntity } from '../../domain/entities/staff-user.entity';

function toDomain(row: UserRow): StaffUserEntity {
  return new StaffUserEntity({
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
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

@Injectable()
export class DrizzleStaffRepository extends StaffRepositoryPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async findPaginated(query: StaffQueryInput): Promise<PaginatedStaffRecords> {
    const conditions: SQL[] = [];

    if (query.search) {
      const pattern = `%${query.search}%`;
      const searchCond = or(
        ilike(users.fullName, pattern),
        ilike(users.email, pattern),
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    if (query.role) {
      conditions.push(eq(users.role, query.role));
    }

    if (query.status === 'ACTIVE') {
      conditions.push(eq(users.isActive, true));
    } else if (query.status === 'INACTIVE') {
      conditions.push(eq(users.isActive, false));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (query.page - 1) * query.limit;

    const [rows, totalResult] = await Promise.all([
      this.drizzle.db
        .select()
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(query.limit)
        .offset(offset),
      this.drizzle.db
        .select({ total: count() })
        .from(users)
        .where(whereClause),
    ]);

    return {
      items: rows.map(toDomain),
      total: Number(totalResult[0]?.total ?? 0),
    };
  }

  async findById(id: string): Promise<StaffUserEntity | null> {
    const [row] = await this.drizzle.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row ? toDomain(row) : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const normalized = email.trim().toLowerCase();
    const [row] = await this.drizzle.db
      .select({ id: users.id })
      .from(users)
      .where(sql`LOWER(${users.email}) = ${normalized}`)
      .limit(1);

    return Boolean(row);
  }

  async create(input: CreateStaffRecordInput): Promise<StaffUserEntity> {
    const [created] = await this.drizzle.db
      .insert(users)
      .values({
        id: input.id,
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        avatarPath: null,
        role: input.role,
        isActive: true,
        mustChangePassword: true,
        tokenVersion: 1,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create staff record');
    }
    return toDomain(created);
  }

  async updateActiveStatus(
    userId: string,
    isActive: boolean,
  ): Promise<StaffUserEntity> {
    const [updated] = await this.drizzle.db
      .update(users)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Usuario no encontrado');
    }
    return toDomain(updated);
  }

  async resetTemporaryPassword(
    userId: string,
    passwordHash: string,
  ): Promise<StaffUserEntity> {
    const [updated] = await this.drizzle.db
      .update(users)
      .set({
        passwordHash,
        mustChangePassword: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Usuario no encontrado');
    }
    return toDomain(updated);
  }

  async updateOwnProfile(
    input: UpdateOwnProfileRecordInput,
  ): Promise<StaffUserEntity> {
    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.fullName !== undefined) {
      updates.fullName = input.fullName;
    }
    if (input.phone !== undefined) {
      updates.phone = input.phone;
    }
    if (input.newPasswordHash) {
      updates.passwordHash = input.newPasswordHash;
    }

    const [updated] = await this.drizzle.db
      .update(users)
      .set(updates)
      .where(eq(users.id, input.userId))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Perfil no encontrado');
    }
    return toDomain(updated);
  }

  async updateAvatarPath(
    userId: string,
    avatarPath: string | null,
  ): Promise<StaffUserEntity> {
    const [updated] = await this.drizzle.db
      .update(users)
      .set({
        avatarPath,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Perfil no encontrado');
    }
    return toDomain(updated);
  }
}
