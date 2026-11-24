import { Injectable } from '@nestjs/common';
import {
  StaffMemberDto,
  ToggleStaffStatusInput,
} from '@alex-joyeria/shared-schemas';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { SessionRevocationPort } from '../../../auth/application/ports/in/session-revocation.port';
import { ToggleStaffStatusUseCasePort } from '../ports/in/staff.use-cases.port';
import { StaffRepositoryPort } from '../ports/out/staff-repository.port';

@Injectable()
export class ToggleStaffStatusUseCase extends ToggleStaffStatusUseCasePort {
  constructor(
    private readonly staffRepo: StaffRepositoryPort,
    private readonly sessionRevocation: SessionRevocationPort,
  ) {
    super();
  }

  async execute(
    actorId: string,
    targetUserId: string,
    input: ToggleStaffStatusInput,
  ): Promise<StaffMemberDto> {
    const target = await this.staffRepo.findById(targetUserId);
    if (!target) {
      throw new NotFoundDomainException('Usuario no encontrado');
    }

    target.assertCanToggleStatus(actorId, input.isActive);

    const updated = await this.staffRepo.updateActiveStatus(
      targetUserId,
      input.isActive,
    );

    if (!input.isActive) {
      await this.sessionRevocation.revokeAllUserSessions(targetUserId);
    }

    return updated.toDto();
  }
}
