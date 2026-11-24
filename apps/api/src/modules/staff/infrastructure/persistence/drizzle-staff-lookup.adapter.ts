import { Injectable } from '@nestjs/common';
import { inArray } from 'drizzle-orm';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import { users } from '../../../../infrastructure/database/schema';
import { StaffLookupPort } from '../../application/ports/in/staff-lookup.port';

@Injectable()
export class DrizzleStaffLookupAdapter extends StaffLookupPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async getNamesByIds(ids: string[]): Promise<Map<string, string>> {
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length === 0) {
      return new Map();
    }

    const rows = await this.drizzle.db
      .select({ id: users.id, fullName: users.fullName })
      .from(users)
      .where(inArray(users.id, uniqueIds));

    return new Map(rows.map((row) => [row.id, row.fullName]));
  }
}
