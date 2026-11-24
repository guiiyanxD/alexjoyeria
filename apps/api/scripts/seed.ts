import * as path from 'node:path';
import { hash as argon2Hash } from '@node-rs/argon2';
import * as dotenv from 'dotenv';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { v7 as uuidv7 } from 'uuid';
import * as schema from '../src/infrastructure/database/schema';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function toSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DEFAULT_CATEGORIES = [
  'Anillos',
  'Collares',
  'Pulseras',
  'Aretes',
  'Dijes',
  'Cadenas',
  'Relojes',
  'Set / Conjuntos',
];

const DEFAULT_MATERIALS = [
  'Oro 18K',
  'Oro 24K',
  'Oro Blanco 18K',
  'Oro Rosa 18K',
  'Plata 925',
  'Platino',
  'Acero Quirúrgico',
];

async function runSeed(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL no está configurada');
  }

  const adminEmail = (
    process.env.ADMIN_EMAIL ?? 'admin@alexjoyeria.com'
  ).toLowerCase();
  const adminPassword =
    process.env.ADMIN_INITIAL_PASSWORD ?? 'AdminJoyeria2026!';
  const adminFullName =
    process.env.ADMIN_FULL_NAME ?? 'Administrador Principal';

  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema });

  try {
    // 1. Default Branch (Casa Matriz)
    const [existingBranch] = await db
      .select({ id: schema.branches.id })
      .from(schema.branches)
      .where(eq(schema.branches.isDefault, true))
      .limit(1);

    if (!existingBranch) {
      await db
        .insert(schema.branches)
        .values({
          id: uuidv7(),
          code: 'MAIN',
          name: 'Casa Matriz',
          isDefault: true,
          isActive: true,
        })
        .onConflictDoNothing();
    }

    // 2. Singleton Store Settings
    const [existingSettings] = await db
      .select({ id: schema.storeSettings.id })
      .from(schema.storeSettings)
      .limit(1);

    if (!existingSettings) {
      await db.insert(schema.storeSettings).values({
        id: uuidv7(),
        storeName: 'ALEX JOYERÍA',
        currencyCode: 'USD',
        currencySymbol: '$',
        displayDecimals: 0,
        defaultProfitAmount: '150.00',
        lowStockThreshold: 3,
      });
    }

    // 3. Initial ADMIN user (idempotent)
    const [existingAdmin] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(sql`LOWER(${schema.users.email}) = ${adminEmail}`)
      .limit(1);

    if (!existingAdmin) {
      const passwordHash = await argon2Hash(adminPassword, {
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });
      await db.insert(schema.users).values({
        id: uuidv7(),
        email: adminEmail,
        passwordHash,
        fullName: adminFullName,
        phone: null,
        avatarPath: null,
        role: 'ADMIN',
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 1,
      });
    }

    // 4. Category Presets
    for (const name of DEFAULT_CATEGORIES) {
      const slug = toSlug(name);
      await db
        .insert(schema.categories)
        .values({
          id: uuidv7(),
          name,
          slug,
          isActive: true,
        })
        .onConflictDoNothing();
    }

    // 5. Material Presets
    for (const name of DEFAULT_MATERIALS) {
      const slug = toSlug(name);
      await db
        .insert(schema.materials)
        .values({
          id: uuidv7(),
          name,
          slug,
          isActive: true,
        })
        .onConflictDoNothing();
    }

    console.log('[seed] Datos iniciales de ALEX JOYERÍA verificados.');
  } finally {
    await pool.end();
  }
}

runSeed().catch((err: unknown) => {
  console.error('[seed] Error ejecutando seed:', err);
  process.exit(1);
});
