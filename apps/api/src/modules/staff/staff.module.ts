import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StaffLookupPort } from './application/ports/in/staff-lookup.port';
import {
  CreateStaffUseCasePort,
  GetOwnProfileUseCasePort,
  ListStaffUseCasePort,
  ResetStaffPasswordUseCasePort,
  ToggleStaffStatusUseCasePort,
  UpdateOwnAvatarUseCasePort,
  UpdateOwnProfileUseCasePort,
} from './application/ports/in/staff.use-cases.port';
import { StaffRepositoryPort } from './application/ports/out/staff-repository.port';
import { CreateStaffUseCase } from './application/use-cases/create-staff.use-case';
import { ListStaffUseCase } from './application/use-cases/list-staff.use-case';
import {
  GetOwnProfileUseCase,
  UpdateOwnAvatarUseCase,
  UpdateOwnProfileUseCase,
} from './application/use-cases/profile.use-case';
import { ResetStaffPasswordUseCase } from './application/use-cases/reset-staff-password.use-case';
import { ToggleStaffStatusUseCase } from './application/use-cases/toggle-staff-status.use-case';
import { ProfileController } from './infrastructure/http/profile.controller';
import { StaffController } from './infrastructure/http/staff.controller';
import { DrizzleStaffLookupAdapter } from './infrastructure/persistence/drizzle-staff-lookup.adapter';
import { DrizzleStaffRepository } from './infrastructure/persistence/drizzle-staff.repository';

@Module({
  imports: [AuthModule],
  controllers: [StaffController, ProfileController],
  providers: [
    {
      provide: StaffRepositoryPort,
      useClass: DrizzleStaffRepository,
    },
    {
      provide: StaffLookupPort,
      useClass: DrizzleStaffLookupAdapter,
    },
    {
      provide: ListStaffUseCasePort,
      useClass: ListStaffUseCase,
    },
    {
      provide: CreateStaffUseCasePort,
      useClass: CreateStaffUseCase,
    },
    {
      provide: ToggleStaffStatusUseCasePort,
      useClass: ToggleStaffStatusUseCase,
    },
    {
      provide: ResetStaffPasswordUseCasePort,
      useClass: ResetStaffPasswordUseCase,
    },
    {
      provide: GetOwnProfileUseCasePort,
      useClass: GetOwnProfileUseCase,
    },
    {
      provide: UpdateOwnProfileUseCasePort,
      useClass: UpdateOwnProfileUseCase,
    },
    {
      provide: UpdateOwnAvatarUseCasePort,
      useClass: UpdateOwnAvatarUseCase,
    },
  ],
  exports: [StaffLookupPort],
})
export class StaffModule {}
