import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DrizzleService } from '../../../infrastructure/database/drizzle.service';
import { branches } from '../../../infrastructure/database/schema';
import {
  BranchContext,
  BranchContextPort,
} from '../../application/ports/branch-context.port';
import { NotFoundDomainException } from '../../domain/domain.exception';

@Injectable()
export class DefaultBranchContextAdapter extends BranchContextPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async resolveDefaultBranch(): Promise<BranchContext> {
    const [branch] = await this.drizzle.db
      .select({
        branchId: branches.id,
        code: branches.code,
        name: branches.name,
      })
      .from(branches)
      .where(and(eq(branches.isDefault, true), eq(branches.isActive, true)))
      .limit(1);

    if (!branch) {
      throw new NotFoundDomainException(
        'No existe una sucursal principal activa configurada',
        'DEFAULT_BRANCH_MISSING',
      );
    }

    return branch;
  }
}
