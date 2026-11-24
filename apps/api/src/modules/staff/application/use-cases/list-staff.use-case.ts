import { Injectable } from '@nestjs/common';
import { StaffQueryInput } from '@alex-joyeria/shared-schemas';
import {
  ListStaffUseCasePort,
  StaffListResult,
} from '../ports/in/staff.use-cases.port';
import { StaffRepositoryPort } from '../ports/out/staff-repository.port';

@Injectable()
export class ListStaffUseCase extends ListStaffUseCasePort {
  constructor(private readonly staffRepo: StaffRepositoryPort) {
    super();
  }

  async execute(query: StaffQueryInput): Promise<StaffListResult> {
    const { items, total } = await this.staffRepo.findPaginated(query);
    return {
      items: items.map((entity) => entity.toDto()),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }
}
