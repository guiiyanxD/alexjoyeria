import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  MAX_AVATAR_IMAGE_BYTES,
  StaffMemberDto,
  UpdateOwnProfileInput,
  updateOwnProfileSchema,
} from '@alex-joyeria/shared-schemas';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { ValidationDomainException } from '../../../../common/domain/domain.exception';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../../common/infrastructure/http/auth-decorators';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import { setAuthSessionCookies } from '../../../auth/infrastructure/http/auth-cookies.helper';
import {
  GetOwnProfileUseCasePort,
  UpdateOwnAvatarUseCasePort,
  UpdateOwnProfileUseCasePort,
} from '../../application/ports/in/staff.use-cases.port';

@Controller('profile')
export class ProfileController {
  private readonly secureCookies: boolean;

  constructor(
    private readonly getOwnProfileUseCase: GetOwnProfileUseCasePort,
    private readonly updateOwnProfileUseCase: UpdateOwnProfileUseCasePort,
    private readonly updateOwnAvatarUseCase: UpdateOwnAvatarUseCasePort,
    configService: ConfigService,
  ) {
    this.secureCookies =
      configService.get<string>('COOKIE_SECURE', 'false') === 'true';
  }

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
    @Res({ passthrough: true }) res: Response,
  ): Promise<StaffMemberDto> {
    const result = await this.updateOwnProfileUseCase.execute(user.id, input);
    if (result.rotatedSession) {
      setAuthSessionCookies(res, result.rotatedSession, this.secureCookies);
    }
    return result.profile;
  }

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_AVATAR_IMAGE_BYTES },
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
