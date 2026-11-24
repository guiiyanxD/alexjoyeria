import { Injectable } from '@nestjs/common';
import {
  StaffMemberDto,
  UpdateOwnProfileInput,
} from '@alex-joyeria/shared-schemas';
import { MediaStoragePort } from '../../../../common/application/ports/media-storage.port';
import { PasswordHasherPort } from '../../../../common/application/ports/password-hasher.port';
import {
  NotFoundDomainException,
  UnauthorizedDomainException,
} from '../../../../common/domain/domain.exception';
import {
  GetOwnProfileUseCasePort,
  UpdateOwnAvatarUseCasePort,
  UpdateOwnProfileUseCasePort,
} from '../ports/in/staff.use-cases.port';
import { StaffRepositoryPort } from '../ports/out/staff-repository.port';

@Injectable()
export class GetOwnProfileUseCase extends GetOwnProfileUseCasePort {
  constructor(private readonly staffRepo: StaffRepositoryPort) {
    super();
  }

  async execute(userId: string): Promise<StaffMemberDto> {
    const user = await this.staffRepo.findById(userId);
    if (!user) {
      throw new NotFoundDomainException('Perfil no encontrado');
    }
    return user.toDto();
  }
}

@Injectable()
export class UpdateOwnProfileUseCase extends UpdateOwnProfileUseCasePort {
  constructor(
    private readonly staffRepo: StaffRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
  ) {
    super();
  }

  async execute(
    userId: string,
    input: UpdateOwnProfileInput,
  ): Promise<StaffMemberDto> {
    const existing = await this.staffRepo.findById(userId);
    if (!existing) {
      throw new NotFoundDomainException('Perfil no encontrado');
    }

    let newPasswordHash: string | undefined;
    if (input.newPassword && input.currentPassword) {
      const currentValid = await this.passwordHasher.verify(
        existing.passwordHash,
        input.currentPassword,
      );
      if (!currentValid) {
        throw new UnauthorizedDomainException(
          'La contraseña actual es incorrecta',
          'INVALID_CURRENT_PASSWORD',
        );
      }
      newPasswordHash = await this.passwordHasher.hash(input.newPassword);
    }

    const updated = await this.staffRepo.updateOwnProfile({
      userId,
      fullName: input.fullName,
      phone: input.phone ?? null,
      newPasswordHash,
    });

    return updated.toDto();
  }
}

@Injectable()
export class UpdateOwnAvatarUseCase extends UpdateOwnAvatarUseCasePort {
  constructor(
    private readonly staffRepo: StaffRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
  ) {
    super();
  }

  async execute(userId: string, fileBuffer: Buffer): Promise<StaffMemberDto> {
    const existing = await this.staffRepo.findById(userId);
    if (!existing) {
      throw new NotFoundDomainException('Perfil no encontrado');
    }

    const newAvatarPath = await this.mediaStorage.saveImage({
      buffer: fileBuffer,
      folder: 'avatars',
      maxDimension: 400,
    });

    const updated = await this.staffRepo.updateAvatarPath(userId, newAvatarPath);
    if (existing.avatarPath) {
      await this.mediaStorage.deleteImage(existing.avatarPath);
    }

    return updated.toDto();
  }
}
