import {
  CreateStaffInput,
  PaginationMeta,
  ResetStaffPasswordInput,
  StaffMemberDto,
  StaffQueryInput,
  ToggleStaffStatusInput,
  UpdateOwnProfileInput,
} from '@alex-joyeria/shared-schemas';
import { AuthTokenBundle } from '../../../../auth/application/ports/in/auth.use-cases.port';

export interface UpdateOwnProfileResult {
  profile: StaffMemberDto;
  rotatedSession?: AuthTokenBundle;
}

export interface StaffListResult {
  items: StaffMemberDto[];
  meta: PaginationMeta;
}

export abstract class ListStaffUseCasePort {
  abstract execute(query: StaffQueryInput): Promise<StaffListResult>;
}

export abstract class CreateStaffUseCasePort {
  abstract execute(input: CreateStaffInput): Promise<StaffMemberDto>;
}

export abstract class ToggleStaffStatusUseCasePort {
  abstract execute(
    actorId: string,
    targetUserId: string,
    input: ToggleStaffStatusInput,
  ): Promise<StaffMemberDto>;
}

export abstract class ResetStaffPasswordUseCasePort {
  abstract execute(
    targetUserId: string,
    input: ResetStaffPasswordInput,
  ): Promise<StaffMemberDto>;
}

export abstract class GetOwnProfileUseCasePort {
  abstract execute(userId: string): Promise<StaffMemberDto>;
}

export abstract class UpdateOwnProfileUseCasePort {
  abstract execute(
    userId: string,
    input: UpdateOwnProfileInput,
  ): Promise<UpdateOwnProfileResult>;
}

export abstract class UpdateOwnAvatarUseCasePort {
  abstract execute(userId: string, fileBuffer: Buffer): Promise<StaffMemberDto>;
}
