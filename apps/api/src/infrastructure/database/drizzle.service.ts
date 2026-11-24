import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type AppDatabase = NodePgDatabase<typeof schema>;
export type AppTransaction = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];
export type DbExecutor = AppDatabase | AppTransaction;

@Injectable()
export class DrizzleService implements OnModuleDestroy {
  public readonly pool: Pool;
  public readonly db: AppDatabase;

  constructor(private readonly configService: ConfigService) {
    const databaseUrl = this.configService.getOrThrow<string>('DATABASE_URL');
    this.pool = new Pool({
      connectionString: databaseUrl,
      max: 15,
    });
    this.db = drizzle(this.pool, { schema });
  }

  async runInTransaction<T>(
    callback: (tx: AppTransaction) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(callback);
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
