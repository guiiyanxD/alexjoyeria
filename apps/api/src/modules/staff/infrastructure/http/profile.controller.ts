import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  StaffMemberDto,
  UpdateOwnProfileInput,
  updateOwnProfileSchema,
} from '@alex-joyeria/shared-schemas';
import { memoryStorage } from 'multer';
import { ValidationDomainException } from '../../../../common/domain/domain.exception';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../../common/infrastructure/http/auth-decorators';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import {
  GetOwnProfileUseCasePort,
  UpdateOwnAvatarUseCasePort,
  UpdateOwnProfileUseCasePort,
} from '../../application/ports/in/staff.use-cases.port';

@Controller('profile')
export class ProfileController {
  constructor(
    private readonly getOwnProfileUseCase: GetOwnProfileUseCasePort,
    private readonly updateOwnProfileUseCase: UpdateOwnProfileUseCasePort,
    private readonly updateOwnAvatarUseCase: UpdateOwnAvatarUseCasePort,
  ) {}

  @Get()
  async getOwnProfile(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StaffMemberDto> {
    return this.getOwnProfileUseCase.execute(user.id);
  }

  @Patch()
  async updateOwnProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateOwnProfileSchema))
    input: UpdateOwnProfileInput,
  ): Promise<StaffMemberDto> {
    return this.updateOwnProfileUseCase.execute(user.id, input);
  }

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<StaffMemberDto> {
    if (!file || !file.buffer) {
      throw new ValidationDomainException('Debes adjuntar un archivo de imagen');
    }
    return this.updateOwnAvatarUseCase.execute(user.id, file.buffer);
  }
}
