import { StaffQueryInput, UserRole } from '@alex-joyeria/shared-schemas';
import { StaffUserEntity } from '../../../domain/entities/staff-user.entity';

export interface CreateStaffRecordInput {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
}

export interface UpdateOwnProfileRecordInput {
  userId: string;
  fullName?: string;
  phone?: string | null;
  newPasswordHash?: string;
}

export interface PaginatedStaffRecords {
  items: StaffUserEntity[];
  total: number;
}

export abstract class StaffRepositoryPort {
  abstract findPaginated(
    query: StaffQueryInput,
  ): Promise<PaginatedStaffRecords>;
  abstract findById(id: string): Promise<StaffUserEntity | null>;
  abstract existsByEmail(email: string): Promise<boolean>;
  abstract create(input: CreateStaffRecordInput): Promise<StaffUserEntity>;
  abstract updateActiveStatus(
    userId: string,
    isActive: boolean,
  ): Promise<StaffUserEntity>;
  abstract resetTemporaryPassword(
    userId: string,
    passwordHash: string,
  ): Promise<StaffUserEntity>;
  abstract updateOwnProfile(
    input: UpdateOwnProfileRecordInput,
  ): Promise<StaffUserEntity>;
  abstract updateAvatarPath(
    userId: string,
    avatarPath: string | null,
  ): Promise<StaffUserEntity>;
}
