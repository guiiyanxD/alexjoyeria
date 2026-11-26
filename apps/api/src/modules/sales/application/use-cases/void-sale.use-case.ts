import { Injectable } from '@nestjs/common';
import { SaleDto, VoidSaleInput } from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { StaffLookupPort } from '../../../staff/application/ports/in/staff-lookup.port';
import { VoidSaleUseCasePort } from '../ports/in/sales.use-cases.port';
import { SalesRepositoryPort } from '../ports/out/sales-repository.port';
import { hydrateSalesWithStaffNames } from './sale-hydration.helper';

@Injectable()
export class VoidSaleUseCase extends VoidSaleUseCasePort {
  constructor(
    private readonly salesRepo: SalesRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly staffLookup: StaffLookupPort,
  ) {
    super();
  }

  async execute(
    actorId: string,
    saleId: string,
    input: VoidSaleInput,
  ): Promise<SaleDto> {
    const branch = await this.branchContext.resolveDefaultBranch();
    const voided = await this.salesRepo.voidSaleTransactional({
      branchId: branch.branchId,
      saleId,
      voidedById: actorId,
      reason: input.reason,
    });

    const [hydrated] = await hydrateSalesWithStaffNames(
      [voided],
      this.staffLookup,
    );
    return hydrated!.toProjectionForRole('ADMIN');
  }
}
