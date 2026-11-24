import { Injectable } from '@nestjs/common';
import { CreateStaffInput, StaffMemberDto } from '@alex-joyeria/shared-schemas';
import { PasswordHasherPort } from '../../../../common/application/ports/password-hasher.port';
import { ConflictDomainException } from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { CreateStaffUseCasePort } from '../ports/in/staff.use-cases.port';
import { StaffRepositoryPort } from '../ports/out/staff-repository.port';

@Injectable()
export class CreateStaffUseCase extends CreateStaffUseCasePort {
  constructor(
    private readonly staffRepo: StaffRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
  ) {
    super();
  }

  async execute(input: CreateStaffInput): Promise<StaffMemberDto> {
    const exists = await this.staffRepo.existsByEmail(input.email);
    if (exists) {
      throw new ConflictDomainException(
        'Ya existe un miembro del personal registrado con ese correo',
        'EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.initialPassword);
    const created = await this.staffRepo.create({
      id: generateUuidV7(),
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone ?? null,
      role: input.role,
    });

    return created.toDto();
  }
}
