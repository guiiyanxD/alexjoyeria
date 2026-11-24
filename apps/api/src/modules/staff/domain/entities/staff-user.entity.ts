import { StaffMemberDto, UserRole } from '@alex-joyeria/shared-schemas';
import { ForbiddenDomainException } from '../../../../common/domain/domain.exception';

export interface StaffUserProps {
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
  createdAt: Date;
  updatedAt: Date;
}

export class StaffUserEntity {
  constructor(private readonly props: StaffUserProps) {}

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get avatarPath(): string | null {
    return this.props.avatarPath;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  assertCanToggleStatus(actorId: string, nextIsActive: boolean): void {
    if (this.props.id === actorId && !nextIsActive) {
      throw new ForbiddenDomainException(
        'No puedes desactivar tu propia cuenta de administrador',
        'CANNOT_DEACTIVATE_SELF',
      );
    }
  }

  toDto(): StaffMemberDto {
    return {
      id: this.props.id,
      email: this.props.email,
      fullName: this.props.fullName,
      phone: this.props.phone,
      avatarPath: this.props.avatarPath,
      role: this.props.role,
      isActive: this.props.isActive,
      mustChangePassword: this.props.mustChangePassword,
      createdAt: this.props.createdAt.toISOString(),
      updatedAt: this.props.updatedAt.toISOString(),
    };
  }
}
