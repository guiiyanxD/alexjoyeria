import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  CreateStaffInput,
  createStaffSchema,
  ResetStaffPasswordInput,
  resetStaffPasswordSchema,
  StaffMemberDto,
  StaffQueryInput,
  staffQuerySchema,
  ToggleStaffStatusInput,
  toggleStaffStatusSchema,
  uuidSchema,
} from '@alex-joyeria/shared-schemas';
import {
  AuthenticatedUser,
  CurrentUser,
  Roles,
} from '../../../../common/infrastructure/http/auth-decorators';
import { PaginatedResult } from '../../../../common/infrastructure/http/response.interceptor';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import {
  CreateStaffUseCasePort,
  ListStaffUseCasePort,
  ResetStaffPasswordUseCasePort,
  ToggleStaffStatusUseCasePort,
} from '../../application/ports/in/staff.use-cases.port';

@Roles('ADMIN')
@Controller('staff')
export class StaffController {
  constructor(
    private readonly listStaffUseCase: ListStaffUseCasePort,
    private readonly createStaffUseCase: CreateStaffUseCasePort,
    private readonly toggleStaffStatusUseCase: ToggleStaffStatusUseCasePort,
    private readonly resetStaffPasswordUseCase: ResetStaffPasswordUseCasePort,
  ) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(staffQuerySchema)) query: StaffQueryInput,
  ): Promise<PaginatedResult<StaffMemberDto>> {
    const result = await this.listStaffUseCase.execute(query);
    return new PaginatedResult(result.items, result.meta);
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(createStaffSchema)) input: CreateStaffInput,
  ): Promise<StaffMemberDto> {
    return this.createStaffUseCase.execute(input);
  }

  @Patch(':id/status')
  async toggleStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(toggleStaffStatusSchema))
    input: ToggleStaffStatusInput,
  ): Promise<StaffMemberDto> {
    return this.toggleStaffStatusUseCase.execute(actor.id, id, input);
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(resetStaffPasswordSchema))
    input: ResetStaffPasswordInput,
  ): Promise<StaffMemberDto> {
    return this.resetStaffPasswordUseCase.execute(id, input);
  }
}
