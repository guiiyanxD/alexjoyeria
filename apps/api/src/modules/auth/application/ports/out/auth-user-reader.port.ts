import { UserRole } from '@alex-joyeria/shared-schemas';

export interface AuthUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
  avatarPath: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  tokenVersion: number;
}

export abstract class AuthUserReaderPort {
  abstract findByEmail(email: string): Promise<AuthUserRecord | null>;
  abstract findById(id: string): Promise<AuthUserRecord | null>;
  abstract completeInitialPasswordChange(
    userId: string,
    newPasswordHash: string,
  ): Promise<AuthUserRecord>;
  abstract incrementTokenVersion(userId: string): Promise<void>;
}
