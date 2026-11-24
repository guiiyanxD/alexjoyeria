import { Controller, Get } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DrizzleService } from '../../../infrastructure/database/drizzle.service';
import { Public } from './auth-decorators';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly drizzle: DrizzleService) {}

  @Get()
  async check(): Promise<{ status: 'ok'; database: 'up' }> {
    await this.drizzle.db.execute(sql`SELECT 1`);
    return {
      status: 'ok',
      database: 'up',
    };
  }
}
