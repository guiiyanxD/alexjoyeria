import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { inArray, sql } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../../../app.module';
import { PasswordHasherPort } from '../../../common/application/ports/password-hasher.port';
import { generateUuidV7 } from '../../../common/domain/uuid';
import { DomainExceptionFilter } from '../../../common/infrastructure/http/domain-exception.filter';
import { ResponseInterceptor } from '../../../common/infrastructure/http/response.interceptor';
import { DrizzleService } from '../../../infrastructure/database/drizzle.service';
import {
  branchInventory,
  inventoryMovements,
  jewels,
  saleItems,
  sales,
  users,
} from '../../../infrastructure/database/schema';

describe('POS Sales ACID Concurrency & RBAC E2E (PostgreSQL)', () => {
  let app: INestApplication;
  let drizzle: DrizzleService;
  const ts = Date.now();
  const adminEmail = `admin.pos.e2e.${ts}@alexjoyeria.com`;
  const sellerAEmail = `sellera.pos.e2e.${ts}@alexjoyeria.com`;
  const sellerBEmail = `sellerb.pos.e2e.${ts}@alexjoyeria.com`;
  const testPassword = 'PosE2ePassword1';
  const createdJewelIds: string[] = [];
  const createdSaleIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalFilters(new DomainExceptionFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());
    await app.init();

    drizzle = app.get(DrizzleService);
    const hasher = app.get(PasswordHasherPort);
    const hash = await hasher.hash(testPassword);

    await drizzle.db.insert(users).values([
      {
        id: generateUuidV7(),
        email: adminEmail,
        passwordHash: hash,
        fullName: 'Admin POS E2E',
        role: 'ADMIN',
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 1,
      },
      {
        id: generateUuidV7(),
        email: sellerAEmail,
        passwordHash: hash,
        fullName: 'Vendedor A POS E2E',
        role: 'SELLER',
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 1,
      },
      {
        id: generateUuidV7(),
        email: sellerBEmail,
        passwordHash: hash,
        fullName: 'Vendedor B POS E2E',
        role: 'SELLER',
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 1,
      },
    ]);
  });

  afterAll(async () => {
    if (drizzle) {
      if (createdSaleIds.length > 0) {
        await drizzle.db
          .delete(saleItems)
          .where(inArray(saleItems.saleId, createdSaleIds));
        await drizzle.db
          .delete(sales)
          .where(inArray(sales.id, createdSaleIds));
      }
      if (createdJewelIds.length > 0) {
        await drizzle.db
          .delete(inventoryMovements)
          .where(inArray(inventoryMovements.jewelId, createdJewelIds));
        await drizzle.db
          .delete(branchInventory)
          .where(inArray(branchInventory.jewelId, createdJewelIds));
        await drizzle.db
          .delete(jewels)
          .where(inArray(jewels.id, createdJewelIds));
      }
      await drizzle.db
        .delete(users)
        .where(
          sql`LOWER(${users.email}) IN (${adminEmail}, ${sellerAEmail}, ${sellerBEmail})`,
        );
    }
    if (app) {
      await app.close();
    }
  });

  it('prevents concurrent double-selling of the last unit (SELECT FOR UPDATE), enforces discounts >= arrivalPrice blindly for SELLER, supports BOB & idempotency, and prevents double-void', async () => {
    const adminAgent = request.agent(app.getHttpServer());
    const sellerAAgent = request.agent(app.getHttpServer());
    const sellerBAgent = request.agent(app.getHttpServer());

    await adminAgent
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: testPassword })
      .expect(200);
    await sellerAAgent
      .post('/api/v1/auth/login')
      .send({ email: sellerAEmail, password: testPassword })
      .expect(200);
    await sellerBAgent
      .post('/api/v1/auth/login')
      .send({ email: sellerBEmail, password: testPassword })
      .expect(200);

    const catRes = await adminAgent
      .get('/api/v1/catalog-config/categories?activeOnly=true')
      .expect(200);
    const matRes = await adminAgent
      .get('/api/v1/catalog-config/materials?activeOnly=true')
      .expect(200);

    // 1. Create a unique single-unit jewel (stock = 1, arrivalPrice = 300, salePrice = 450)
    const jewelSingleRes = await adminAgent
      .post('/api/v1/jewels')
      .send({
        sku: `POS-SGL-${String(ts).slice(-6)}`,
        name: `Anillo Único POS ${ts}`,
        categoryId: catRes.body.data[0].id,
        materialId: matRes.body.data[0].id,
        weightGrams: 5.0,
        arrivalPrice: 300,
        salePrice: 450,
        initialStock: 1,
      })
      .expect(201);
    const singleJewelId = jewelSingleRes.body.data.id as string;
    createdJewelIds.push(singleJewelId);

    // 2. Concurrent double-sale race on the last unit (stock = 1)
    const [raceA, raceB] = await Promise.all([
      sellerAAgent.post('/api/v1/sales').send({
        idempotencyKey: generateUuidV7(),
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 500,
        items: [{ jewelId: singleJewelId, quantity: 1, unitDiscount: 0 }],
      }),
      sellerBAgent.post('/api/v1/sales').send({
        idempotencyKey: generateUuidV7(),
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 500,
        items: [{ jewelId: singleJewelId, quantity: 1, unitDiscount: 0 }],
      }),
    ]);

    const raceStatuses = [raceA.status, raceB.status].sort((a, b) => a - b);
    expect(raceStatuses).toEqual([201, 409]);

    const winnerRes = raceA.status === 201 ? raceA : raceB;
    const loserRes = raceA.status === 409 ? raceA : raceB;
    const firstSaleId = winnerRes.body.data.id as string;
    createdSaleIds.push(firstSaleId);

    expect(loserRes.body.error.code).toBe('INSUFFICIENT_STOCK');

    // Stock must be exactly 0 (never -1)
    const jewelAfterRace = await adminAgent
      .get(`/api/v1/jewels/${singleJewelId}`)
      .expect(200);
    expect(jewelAfterRace.body.data.stock).toBe(0);

    // 3. SELLER discount below arrivalPrice fails 422 without leaking arrivalPrice 300
    const jewelMultiRes = await adminAgent
      .post('/api/v1/jewels')
      .send({
        sku: `POS-MLT-${String(ts).slice(-6)}`,
        name: `Collar Descuento POS ${ts}`,
        categoryId: catRes.body.data[0].id,
        materialId: matRes.body.data[0].id,
        weightGrams: 7.2,
        arrivalPrice: 300,
        salePrice: 450,
        initialStock: 3,
      })
      .expect(201);
    const multiJewelId = jewelMultiRes.body.data.id as string;
    createdJewelIds.push(multiJewelId);

    const badDiscountRes = await sellerAAgent
      .post('/api/v1/sales')
      .send({
        idempotencyKey: generateUuidV7(),
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 300,
        items: [{ jewelId: multiJewelId, quantity: 1, unitDiscount: 200 }],
      })
      .expect(422);
    expect(badDiscountRes.body.error.code).toBe('BELOW_ARRIVAL_PRICE');
    expect(badDiscountRes.body.error.message).not.toContain('300');

    // 4. SELLER applies valid discount ($50 -> $400) paying in BOB (rate 6.96 -> 2784.00 Bs, tender 2800 -> change 16)
    const idemKey = generateUuidV7();
    const bobSaleRes = await sellerAAgent
      .post('/api/v1/sales')
      .send({
        idempotencyKey: idemKey,
        isCasualCustomer: false,
        customerName: 'María Rojas',
        customerPhone: '70123456',
        paymentMethod: 'CASH',
        paymentCurrency: 'BOB',
        exchangeRate: 6.96,
        amountTendered: 2800,
        items: [{ jewelId: multiJewelId, quantity: 1, unitDiscount: 50 }],
      })
      .expect(201);

    const bobSaleId = bobSaleRes.body.data.id as string;
    createdSaleIds.push(bobSaleId);
    expect(bobSaleRes.body.data.saleNumber).toMatch(/^VTA-\d{4,}$/);
    expect(bobSaleRes.body.data.totalAmount).toBe(400);
    expect(bobSaleRes.body.data.paidTotalAmount).toBe(2784);
    expect(bobSaleRes.body.data.changeAmount).toBe(16);
    expect(bobSaleRes.body.data.totalProfit).toBeUndefined();
    expect(bobSaleRes.body.data.totalArrivalCost).toBeUndefined();
    expect(bobSaleRes.body.data.items[0].unitArrivalPrice).toBeUndefined();

    // 5. Concurrent double-click race with IDENTICAL idempotencyKey on the LAST unit (stock = 1)
    const lastUnitJewelRes = await adminAgent
      .post('/api/v1/jewels')
      .send({
        sku: `POS-IDM-${String(ts).slice(-6)}`,
        name: `Pulsera Idempotencia POS ${ts}`,
        categoryId: catRes.body.data[0].id,
        materialId: matRes.body.data[0].id,
        weightGrams: 3.1,
        arrivalPrice: 200,
        salePrice: 350,
        initialStock: 1,
      })
      .expect(201);
    const idmJewelId = lastUnitJewelRes.body.data.id as string;
    createdJewelIds.push(idmJewelId);

    const doubleClickKey = generateUuidV7();
    const [clickA, clickB] = await Promise.all([
      sellerAAgent.post('/api/v1/sales').send({
        idempotencyKey: doubleClickKey,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 350,
        items: [{ jewelId: idmJewelId, quantity: 1, unitDiscount: 0 }],
      }),
      sellerAAgent.post('/api/v1/sales').send({
        idempotencyKey: doubleClickKey,
        isCasualCustomer: true,
        paymentMethod: 'CASH',
        paymentCurrency: 'USD',
        amountTendered: 350,
        items: [{ jewelId: idmJewelId, quantity: 1, unitDiscount: 0 }],
      }),
    ]);

    expect(clickA.status).toBe(201);
    expect(clickB.status).toBe(201);
    expect(clickB.body.data.saleNumber).toBe(clickA.body.data.saleNumber);
    createdSaleIds.push(clickA.body.data.id as string);

    const idmJewelAfter = await adminAgent
      .get(`/api/v1/jewels/${idmJewelId}`)
      .expect(200);
    expect(idmJewelAfter.body.data.stock).toBe(0);

    // Replay on previous BOB sale returns same saleNumber and does NOT decrement stock again
    const replayRes = await sellerAAgent
      .post('/api/v1/sales')
      .send({
        idempotencyKey: idemKey,
        isCasualCustomer: false,
        customerName: 'María Rojas',
        customerPhone: '70123456',
        paymentMethod: 'CASH',
        paymentCurrency: 'BOB',
        exchangeRate: 6.96,
        amountTendered: 2800,
        items: [{ jewelId: multiJewelId, quantity: 1, unitDiscount: 50 }],
      })
      .expect(201);
    expect(replayRes.body.data.saleNumber).toBe(bobSaleRes.body.data.saleNumber);

    const jewelAfterBob = await adminAgent
      .get(`/api/v1/jewels/${multiJewelId}`)
      .expect(200);
    expect(jewelAfterBob.body.data.stock).toBe(2);

    // 6. Seller B cannot read Seller A's sale nor void it
    await sellerBAgent.get(`/api/v1/sales/${bobSaleId}`).expect(403);
    await sellerAAgent
      .post(`/api/v1/sales/${bobSaleId}/void`)
      .send({ reason: 'Intento sin permiso' })
      .expect(403);

    // 7. ADMIN inspects profit & fires concurrent double-void -> only 1 succeeds, stock returns once (+1 -> 3)
    const adminSaleRes = await adminAgent
      .get(`/api/v1/sales/${bobSaleId}`)
      .expect(200);
    expect(adminSaleRes.body.data.totalProfit).toBe(100);

    const [voidA, voidB] = await Promise.all([
      adminAgent
        .post(`/api/v1/sales/${bobSaleId}/void`)
        .send({ reason: 'Cliente canceló pedido en mostrador' }),
      adminAgent
        .post(`/api/v1/sales/${bobSaleId}/void`)
        .send({ reason: 'Doble click simultáneo' }),
    ]);

    const voidStatuses = [voidA.status, voidB.status].sort((a, b) => a - b);
    expect(voidStatuses).toEqual([200, 409]);

    const jewelRestored = await adminAgent
      .get(`/api/v1/jewels/${multiJewelId}`)
      .expect(200);
    expect(jewelRestored.body.data.stock).toBe(3);
  });
});
