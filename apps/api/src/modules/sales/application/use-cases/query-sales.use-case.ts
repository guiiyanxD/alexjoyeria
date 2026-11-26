import { Injectable } from '@nestjs/common';
import {
  SaleDto,
  SaleQueryInput,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import {
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../../../common/domain/domain.exception';
import { StaffLookupPort } from '../../../staff/application/ports/in/staff-lookup.port';
import {
  GetSaleByIdUseCasePort,
  ListSalesUseCasePort,
  PaginatedSalesResult,
} from '../ports/in/sales.use-cases.port';
import { SalesRepositoryPort } from '../ports/out/sales-repository.port';
import { hydrateSalesWithStaffNames } from './sale-hydration.helper';

@Injectable()
export class ListSalesUseCase extends ListSalesUseCasePort {
  constructor(
    private readonly salesRepo: SalesRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly staffLookup: StaffLookupPort,
  ) {
    super();
  }

  async execute(
    actorId: string,
    role: UserRole,
    query: SaleQueryInput,
  ): Promise<PaginatedSalesResult> {
    const branch = await this.branchContext.resolveDefaultBranch();
    const { items, total } = await this.salesRepo.findPaginated(
      branch.branchId,
      {
        ...query,
        restrictedSellerId: role === 'SELLER' ? actorId : undefined,
      },
    );

    const hydrated = await hydrateSalesWithStaffNames(items, this.staffLookup);

    return {
      items: hydrated.map((sale) => sale.toProjectionForRole(role)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }
}

@Injectable()
export class GetSaleByIdUseCase extends GetSaleByIdUseCasePort {
  constructor(
    private readonly salesRepo: SalesRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly staffLookup: StaffLookupPort,
  ) {
    super();
  }

  async execute(
    actorId: string,
    role: UserRole,
    saleId: string,
  ): Promise<SaleDto> {
    const branch = await this.branchContext.resolveDefaultBranch();
    const sale = await this.salesRepo.findById(branch.branchId, saleId);
    if (!sale) {
      throw new NotFoundDomainException('Venta no encontrada');
    }

    if (role === 'SELLER' && sale.props.sellerId !== actorId) {
      throw new ForbiddenDomainException(
        'Solo puedes consultar tus propias ventas registradas',
      );
    }

    const [hydrated] = await hydrateSalesWithStaffNames(
      [sale],
      this.staffLookup,
    );
    return hydrated!.toProjectionForRole(role);
  }
}
