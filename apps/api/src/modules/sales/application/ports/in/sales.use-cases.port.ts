import {
  CreateSaleInput,
  PaginationMeta,
  SaleDto,
  SaleQueryInput,
  UserRole,
  VoidSaleInput,
} from '@alex-joyeria/shared-schemas';

export interface PaginatedSalesResult {
  items: SaleDto[];
  meta: PaginationMeta;
}

export abstract class CreateSaleUseCasePort {
  abstract execute(
    actorId: string,
    role: UserRole,
    input: CreateSaleInput,
  ): Promise<SaleDto>;
}

export abstract class ListSalesUseCasePort {
  abstract execute(
    actorId: string,
    role: UserRole,
    query: SaleQueryInput,
  ): Promise<PaginatedSalesResult>;
}

export abstract class GetSaleByIdUseCasePort {
  abstract execute(
    actorId: string,
    role: UserRole,
    saleId: string,
  ): Promise<SaleDto>;
}

export abstract class VoidSaleUseCasePort {
  abstract execute(
    actorId: string,
    saleId: string,
    input: VoidSaleInput,
  ): Promise<SaleDto>;
}
