import {
  AdjustStockInput,
  AdminUpdateJewelInput,
  BulkPublishJewelsInput,
  CreateJewelInput,
  InventoryMovementDto,
  JewelDto,
  JewelQueryInput,
  PaginationMeta,
  PublicJewelShowcaseDto,
  PublicShowcaseConfigDto,
  PublicShowcaseQueryInput,
  SellerUpdateJewelInput,
  UserRole,
} from '@alex-joyeria/shared-schemas';

export interface JewelListResult {
  items: JewelDto[];
  meta: PaginationMeta;
}

export interface AdjustStockResult {
  jewel: JewelDto;
  movement: InventoryMovementDto;
}

export interface PublicShowcaseResult {
  items: PublicJewelShowcaseDto[];
  meta: PaginationMeta;
}

export abstract class ListJewelsUseCasePort {
  abstract execute(
    role: UserRole,
    query: JewelQueryInput,
  ): Promise<JewelListResult>;
}

export abstract class GetJewelByIdUseCasePort {
  abstract execute(role: UserRole, jewelId: string): Promise<JewelDto>;
}

export abstract class CreateJewelUseCasePort {
  abstract execute(
    actorId: string,
    role: UserRole,
    input: CreateJewelInput,
  ): Promise<JewelDto>;
}

export abstract class UpdateJewelUseCasePort {
  abstract execute(
    role: UserRole,
    jewelId: string,
    input: AdminUpdateJewelInput | SellerUpdateJewelInput,
  ): Promise<JewelDto>;
}

export abstract class UploadJewelImageUseCasePort {
  abstract execute(
    role: UserRole,
    jewelId: string,
    fileBuffer: Buffer,
  ): Promise<JewelDto>;
}

export abstract class AdjustStockUseCasePort {
  abstract execute(
    actorId: string,
    role: UserRole,
    jewelId: string,
    input: AdjustStockInput,
  ): Promise<AdjustStockResult>;
}

export abstract class ListJewelMovementsUseCasePort {
  abstract execute(jewelId: string): Promise<InventoryMovementDto[]>;
}

export abstract class SoftDeleteJewelUseCasePort {
  abstract execute(jewelId: string): Promise<{ deleted: true }>;
}

export abstract class BulkPublishJewelsUseCasePort {
  abstract execute(
    input: BulkPublishJewelsInput,
  ): Promise<{ updatedCount: number }>;
}

export abstract class QueryPublicShowcaseUseCasePort {
  abstract execute(
    query: PublicShowcaseQueryInput,
  ): Promise<PublicShowcaseResult>;
}

export abstract class GetPublicShowcaseConfigUseCasePort {
  abstract execute(): Promise<PublicShowcaseConfigDto>;
}
