import { Injectable } from '@nestjs/common';
import {
  ResetStaffPasswordInput,
  StaffMemberDto,
} from '@alex-joyeria/shared-schemas';
import { PasswordHasherPort } from '../../../../common/application/ports/password-hasher.port';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { SessionRevocationPort } from '../../../auth/application/ports/in/session-revocation.port';
import { ResetStaffPasswordUseCasePort } from '../ports/in/staff.use-cases.port';
import { StaffRepositoryPort } from '../ports/out/staff-repository.port';

@Injectable()
export class ResetStaffPasswordUseCase extends ResetStaffPasswordUseCasePort {
  constructor(
    private readonly staffRepo: StaffRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly sessionRevocation: SessionRevocationPort,
  ) {
    super();
  }

  async execute(
    targetUserId: string,
    input: ResetStaffPasswordInput,
  ): Promise<StaffMemberDto> {
    const existing = await this.staffRepo.findById(targetUserId);
    if (!existing) {
      throw new NotFoundDomainException('Usuario no encontrado');
    }

    const passwordHash = await this.passwordHasher.hash(
      input.temporaryPassword,
    );
    const updated = await this.staffRepo.resetTemporaryPassword(
      targetUserId,
      passwordHash,
    );
    await this.sessionRevocation.revokeAllUserSessions(targetUserId);

    return updated.toDto();
  }
}
