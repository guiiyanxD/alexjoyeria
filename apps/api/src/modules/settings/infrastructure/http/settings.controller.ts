import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  OperationalSettingsDto,
  StoreSettingsDto,
  UpdateStoreSettingsInput,
  updateStoreSettingsSchema,
} from '@alex-joyeria/shared-schemas';
import { Roles } from '../../../../common/infrastructure/http/auth-decorators';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import {
  GetOperationalSettingsUseCasePort,
  GetStoreSettingsUseCasePort,
  UpdateStoreSettingsUseCasePort,
} from '../../application/ports/in/settings.use-cases.port';

@Controller('settings')
export class SettingsController {
  constructor(
    private readonly getStoreSettingsUseCase: GetStoreSettingsUseCasePort,
    private readonly getOperationalSettingsUseCase: GetOperationalSettingsUseCasePort,
    private readonly updateStoreSettingsUseCase: UpdateStoreSettingsUseCasePort,
  ) {}

  @Get('operational')
  async getOperational(): Promise<OperationalSettingsDto> {
    return this.getOperationalSettingsUseCase.execute();
  }

  @Roles('ADMIN')
  @Get()
  async getFull(): Promise<StoreSettingsDto> {
    return this.getStoreSettingsUseCase.execute();
  }

  @Roles('ADMIN')
  @Patch()
  async update(
    @Body(new ZodValidationPipe(updateStoreSettingsSchema))
    input: UpdateStoreSettingsInput,
  ): Promise<StoreSettingsDto> {
    return this.updateStoreSettingsUseCase.execute(input);
  }
}
