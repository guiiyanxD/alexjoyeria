import { MAX_JEWEL_IMAGE_BYTES } from '@alex-joyeria/shared-schemas';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { eq, inArray, sql } from 'drizzle-orm';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../../../app.module';
import { MediaStoragePort } from '../../../common/application/ports/media-storage.port';
import { PasswordHasherPort } from '../../../common/application/ports/password-hasher.port';
import { generateUuidV7 } from '../../../common/domain/uuid';
import { DomainExceptionFilter } from '../../../common/infrastructure/http/domain-exception.filter';
import { ResponseInterceptor } from '../../../common/infrastructure/http/response.interceptor';
import { DrizzleService } from '../../../infrastructure/database/drizzle.service';
import {
  branchInventory,
  inventoryMovements,
  jewels,
  storeSettings,
  StoreSettingsRow,
  users,
} from '../../../infrastructure/database/schema';

describe('Inventory, Catalog Config & Settings E2E (PostgreSQL + RBAC)', () => {
  let app: INestApplication;
  let drizzle: DrizzleService;
  let mediaStorage: MediaStoragePort;
  const testAdminEmail = `admin.inv.e2e.${Date.now()}@alexjoyeria.com`;
  const testAdminPassword = 'E2eInvAdminPass1';
  const testSellerEmail = `seller.inv.e2e.${Date.now()}@alexjoyeria.com`;
  const createdJewelIds: string[] = [];
  let createdJewelId: string | null = null;
  let uploadedImagePath: string | null = null;
  let initialSettingsSnapshot: StoreSettingsRow | null = null;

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
    mediaStorage = app.get(MediaStoragePort);

    const hasher = app.get(PasswordHasherPort);
    const adminHash = await hasher.hash(testAdminPassword);
    await drizzle.db.insert(users).values({
      id: generateUuidV7(),
      email: testAdminEmail,
      passwordHash: adminHash,
      fullName: 'Admin Inventario E2E',
      role: 'ADMIN',
      isActive: true,
      mustChangePassword: false,
      tokenVersion: 1,
    });

    const [snapshot] = await drizzle.db.select().from(storeSettings).limit(1);
    initialSettingsSnapshot = snapshot ?? null;
  });

  afterAll(async () => {
    if (uploadedImagePath) {
      await mediaStorage.deleteImage(uploadedImagePath);
    }
    if (drizzle) {
      try {
        if (initialSettingsSnapshot) {
          await drizzle.db
            .update(storeSettings)
            .set({
              storeName: initialSettingsSnapshot.storeName,
              currencyCode: initialSettingsSnapshot.currencyCode,
              currencySymbol: initialSettingsSnapshot.currencySymbol,
              displayDecimals: initialSettingsSnapshot.displayDecimals,
              defaultProfitAmount: initialSettingsSnapshot.defaultProfitAmount,
              lowStockThreshold: initialSettingsSnapshot.lowStockThreshold,
              whatsappPhone: initialSettingsSnapshot.whatsappPhone,
              whatsappMessageTemplate:
                initialSettingsSnapshot.whatsappMessageTemplate,
              updatedAt: initialSettingsSnapshot.updatedAt,
            })
            .where(eq(storeSettings.id, initialSettingsSnapshot.id));
        }
      } finally {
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
            sql`LOWER(${users.email}) IN (${testAdminEmail}, ${testSellerEmail})`,
          );
      }
    }
    if (app) {
      await app.close();
    }
  });

  it('enforces blind-cost writes, role projection, WebP image upload and atomic stock movements', async () => {
    const adminAgent = request.agent(app.getHttpServer());
    const sellerAgent = request.agent(app.getHttpServer());

    await adminAgent
      .post('/api/v1/auth/login')
      .send({
        email: testAdminEmail,
        password: testAdminPassword,
      })
      .expect(200);

    // 1. Create active seller for this E2E flow
    await adminAgent
      .post('/api/v1/staff')
      .send({
        email: testSellerEmail,
        fullName: 'Vendedor Inventario E2E',
        role: 'SELLER',
        initialPassword: 'SellerInvPass1',
      })
      .expect(201);

    await sellerAgent
      .post('/api/v1/auth/login')
      .send({
        email: testSellerEmail,
        password: 'SellerInvPass1',
      })
      .expect(200);

    await sellerAgent
      .post('/api/v1/auth/change-initial-password')
      .send({
        newPassword: 'SellerInvPass2',
        confirmPassword: 'SellerInvPass2',
      })
      .expect(200);

    // 2. Settings access control + partial segment validation
    await sellerAgent.get('/api/v1/settings').expect(403);
    await sellerAgent
      .patch('/api/v1/settings')
      .send({ defaultProfitAmount: 200 })
      .expect(403);
    const opSettings = await sellerAgent
      .get('/api/v1/settings/operational')
      .expect(200);
    expect(opSettings.body.data.defaultProfitAmount).toBe(
      Number(initialSettingsSnapshot?.defaultProfitAmount),
    );

    const adminSettings = await adminAgent.get('/api/v1/settings').expect(200);
    expect(adminSettings.body.data.currencyCode).toBe(
      initialSettingsSnapshot?.currencyCode,
    );

    await adminAgent.patch('/api/v1/settings').send({}).expect(400);
    await adminAgent
      .patch('/api/v1/settings')
      .send({ unknownField: 1 })
      .expect(400);

    // Partial update: finance block does not wipe operations block & vice-versa
    const financePatchRes = await adminAgent
      .patch('/api/v1/settings')
      .send({
        currencyCode: 'USD',
        currencySymbol: '$',
        displayDecimals: 2,
        defaultProfitAmount: 175,
      })
      .expect(200);
    expect(financePatchRes.body.data.defaultProfitAmount).toBe(175);
    expect(financePatchRes.body.data.storeName).toBe(
      adminSettings.body.data.storeName,
    );

    const opsPatchRes = await adminAgent
      .patch('/api/v1/settings')
      .send({
        storeName: 'ALEX JOYERÍA',
        lowStockThreshold: 4,
      })
      .expect(200);
    expect(opsPatchRes.body.data.lowStockThreshold).toBe(4);
    expect(opsPatchRes.body.data.defaultProfitAmount).toBe(175);

    const whatsappPatchRes = await adminAgent
      .patch('/api/v1/settings')
      .send({
        whatsappPhone: '+591 7123-4567',
        whatsappMessageTemplate:
          'Hola {storeName}, me interesa {jewelName} ({sku})',
      })
      .expect(200);
    expect(whatsappPatchRes.body.data.whatsappPhone).toBe('59171234567');
    expect(whatsappPatchRes.body.data.whatsappMessageTemplate).toBe(
      'Hola {storeName}, me interesa {jewelName} ({sku})',
    );
    expect(whatsappPatchRes.body.data.lowStockThreshold).toBe(4);

    // Set deterministic threshold for subsequent jewel stockStatus E2E assertions (restored in afterAll)
    await adminAgent
      .patch('/api/v1/settings')
      .send({
        storeName: adminSettings.body.data.storeName,
        currencyCode: adminSettings.body.data.currencyCode,
        currencySymbol: adminSettings.body.data.currencySymbol,
        displayDecimals: 0,
        defaultProfitAmount: 150,
        lowStockThreshold: 3,
      })
      .expect(200);

    // 3. Catalog config lookup & RBAC
    const categoriesRes = await sellerAgent
      .get('/api/v1/catalog-config/categories?activeOnly=true')
      .expect(200);
    const materialsRes = await sellerAgent
      .get('/api/v1/catalog-config/materials?activeOnly=true')
      .expect(200);
    const categoryId = categoriesRes.body.data[0].id as string;
    const materialId = materialsRes.body.data[0].id as string;

    await sellerAgent
      .post('/api/v1/catalog-config/categories')
      .send({ name: 'Bloqueada' })
      .expect(403);

    // 4. Seller creates jewel (blind-cost write: response hides arrivalPrice & profit)
    const sortTag = `SortE2E-${Date.now()}`;
    const createJewelRes = await sellerAgent
      .post('/api/v1/jewels')
      .send({
        name: `Anillo Zirconia ${sortTag}`,
        description: 'Acabado espejo',
        categoryId,
        materialId,
        weightGrams: 4.5,
        arrivalPrice: 250,
        salePrice: 400,
        initialStock: 3,
      })
      .expect(201);

    createdJewelId = createJewelRes.body.data.id as string;
    createdJewelIds.push(createdJewelId);
    expect(createJewelRes.body.data.arrivalPrice).toBeUndefined();
    expect(createJewelRes.body.data.profit).toBeUndefined();
    expect(createJewelRes.body.data.marginPercent).toBeUndefined();
    expect(createJewelRes.body.data.salePrice).toBe(400);

    // Second jewel for real PostgreSQL sortBy ordering verification
    const secondJewelRes = await adminAgent
      .post('/api/v1/jewels')
      .send({
        name: `Anillo Amatista ${sortTag}`,
        description: 'Edición especial',
        categoryId,
        materialId,
        weightGrams: 6.2,
        arrivalPrice: 500,
        salePrice: 900,
        initialStock: 1,
      })
      .expect(201);
    const secondJewelId = secondJewelRes.body.data.id as string;
    createdJewelIds.push(secondJewelId);

    // 5. Admin inspects same jewel -> sees arrivalPrice=250, profit=150 & marginPercent=37.5; server sortBy orders accurately
    const adminDetail = await adminAgent
      .get(`/api/v1/jewels/${createdJewelId}`)
      .expect(200);
    expect(adminDetail.body.data.arrivalPrice).toBe(250);
    expect(adminDetail.body.data.profit).toBe(150);
    expect(adminDetail.body.data.marginPercent).toBe(37.5);

    const searchQuery = encodeURIComponent(sortTag);
    const byNewest = await adminAgent
      .get(`/api/v1/jewels?search=${searchQuery}&sortBy=newest`)
      .expect(200);
    expect(byNewest.body.data).toHaveLength(2);

    const byStockAsc = await adminAgent
      .get(`/api/v1/jewels?search=${searchQuery}&sortBy=stock_asc`)
      .expect(200);
    expect(byStockAsc.body.data.map((j: { id: string }) => j.id)).toEqual([
      secondJewelId,
      createdJewelId,
    ]);

    const byNameAsc = await adminAgent
      .get(`/api/v1/jewels?search=${searchQuery}&sortBy=name_asc`)
      .expect(200);
    expect(byNameAsc.body.data.map((j: { id: string }) => j.id)).toEqual([
      secondJewelId,
      createdJewelId,
    ]);

    const byPriceDesc = await adminAgent
      .get(`/api/v1/jewels?search=${searchQuery}&sortBy=sale_price_desc`)
      .expect(200);
    expect(byPriceDesc.body.data.map((j: { id: string }) => j.id)).toEqual([
      secondJewelId,
      createdJewelId,
    ]);

    const byPriceAsc = await adminAgent
      .get(`/api/v1/jewels?search=${searchQuery}&sortBy=sale_price_asc`)
      .expect(200);
    expect(byPriceAsc.body.data.map((j: { id: string }) => j.id)).toEqual([
      createdJewelId,
      secondJewelId,
    ]);

    await adminAgent.get('/api/v1/jewels?sortBy=invalid_sort').expect(400);

    // 6. Seller tries updating salePrice -> 403 Forbidden
    await sellerAgent
      .patch(`/api/v1/jewels/${createdJewelId}`)
      .send({ salePrice: 999 })
      .expect(403);

    // 7. Seller rejects > 15 MB jewel photo with Spanish 413, then uploads PNG photo -> converted to WebP
    const oversizedPayloadRes = await sellerAgent
      .post(`/api/v1/jewels/${createdJewelId}/image`)
      .attach('file', Buffer.alloc(MAX_JEWEL_IMAGE_BYTES + 1, 0xff), 'huge.jpg')
      .expect(413);
    expect(oversizedPayloadRes.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(oversizedPayloadRes.body.error.message).toBe(
      'La imagen supera el tamaño máximo permitido',
    );

    const pngBuffer = await sharp({
      create: {
        width: 80,
        height: 80,
        channels: 3,
        background: { r: 221, g: 190, b: 120 },
      },
    })
      .png()
      .toBuffer();

    const uploadRes = await sellerAgent
      .post(`/api/v1/jewels/${createdJewelId}/image`)
      .attach('file', pngBuffer, 'ring.png')
      .expect(201);

    uploadedImagePath = uploadRes.body.data.imagePath as string;
    expect(uploadedImagePath).toMatch(/^jewels\/.+\.webp$/);

    const mediaRes = await request(app.getHttpServer())
      .get(`/api/v1/media/${uploadedImagePath}`)
      .expect(200);
    expect(mediaRes.headers['x-content-type-options']).toBe('nosniff');

    // 8. Atomic stock adjustments + insufficient stock rejection + movement ledger
    const adjustRes = await sellerAgent
      .post(`/api/v1/jewels/${createdJewelId}/stock-movements`)
      .send({
        type: 'ADJUSTMENT_OUT',
        quantityDelta: -2,
        reason: 'Retiro para exhibición en vitrina',
      })
      .expect(201);

    expect(adjustRes.body.data.jewel.stock).toBe(1);
    expect(adjustRes.body.data.jewel.stockStatus).toBe('LOW_STOCK');

    await sellerAgent
      .post(`/api/v1/jewels/${createdJewelId}/stock-movements`)
      .send({
        type: 'ADJUSTMENT_OUT',
        quantityDelta: -5,
        reason: 'No debería permitir stock negativo',
      })
      .expect(422);

    const movementsRes = await sellerAgent
      .get(`/api/v1/jewels/${createdJewelId}/movements`)
      .expect(200);
    expect(movementsRes.body.data).toHaveLength(2);
    expect(movementsRes.body.data[0].user.fullName).toBe(
      'Vendedor Inventario E2E',
    );

    // 9. Public Showcase & Publication Lifecycle (Zero-Cost Projection, Filter & Bulk/Single Publish)
    const publicConfigRes = await request(app.getHttpServer())
      .get('/api/v1/public/showcase/config')
      .expect(200);
    expect(publicConfigRes.body.data.storeName).toBeDefined();
    expect(publicConfigRes.body.data.currencySymbol).toBeDefined();
    expect(publicConfigRes.body.data.whatsappPhone).toBe('59171234567');
    expect(publicConfigRes.body.data.whatsappMessageTemplate).toBe(
      'Hola {storeName}, me interesa {jewelName} ({sku})',
    );
    expect(Array.isArray(publicConfigRes.body.data.categories)).toBe(true);
    expect(Array.isArray(publicConfigRes.body.data.materials)).toBe(true);
    expect('defaultProfitAmount' in publicConfigRes.body.data).toBe(false);
    expect('lowStockThreshold' in publicConfigRes.body.data).toBe(false);

    const publicShowcaseRes = await request(app.getHttpServer())
      .get('/api/v1/public/showcase')
      .expect(200);
    expect(Array.isArray(publicShowcaseRes.body.data)).toBe(true);
    const publishedItem = publicShowcaseRes.body.data.find(
      (item: { id: string }) => item.id === createdJewelId,
    );
    expect(publishedItem).toBeDefined();
    expect('arrivalPrice' in publishedItem).toBe(false);
    expect('profit' in publishedItem).toBe(false);
    expect('marginPercent' in publishedItem).toBe(false);
    expect('stock' in publishedItem).toBe(false);
    expect(publishedItem.isAvailable).toBe(true);

    // Toggle publish to draft
    const toggleDraftRes = await sellerAgent
      .patch(`/api/v1/jewels/${createdJewelId}/publish`)
      .send({ isPublished: false })
      .expect(200);
    expect(toggleDraftRes.body.data.isPublished).toBe(false);

    const showcaseAfterDraft = await request(app.getHttpServer())
      .get('/api/v1/public/showcase')
      .expect(200);
    const hiddenDraftItem = showcaseAfterDraft.body.data.find(
      (item: { id: string }) => item.id === createdJewelId,
    );
    expect(hiddenDraftItem).toBeUndefined();

    // Bulk publish back to published
    const bulkPublishRes = await sellerAgent
      .patch('/api/v1/jewels/bulk-publish')
      .send({ ids: [createdJewelId], isPublished: true })
      .expect(200);
    expect(bulkPublishRes.body.data.updatedCount).toBe(1);

    const showcaseAfterBulk = await request(app.getHttpServer())
      .get('/api/v1/public/showcase')
      .expect(200);
    const restoredItem = showcaseAfterBulk.body.data.find(
      (item: { id: string }) => item.id === createdJewelId,
    );
    expect(restoredItem).toBeDefined();

    // 10. Only ADMIN can soft-delete
    await sellerAgent.delete(`/api/v1/jewels/${createdJewelId}`).expect(403);
    await adminAgent.delete(`/api/v1/jewels/${createdJewelId}`).expect(200);
    await adminAgent.get(`/api/v1/jewels/${createdJewelId}`).expect(404);

    // After soft-delete, item must NOT appear in public showcase
    const showcaseAfterDelete = await request(app.getHttpServer())
      .get('/api/v1/public/showcase')
      .expect(200);
    const deletedInShowcase = showcaseAfterDelete.body.data.find(
      (item: { id: string }) => item.id === createdJewelId,
    );
    expect(deletedInShowcase).toBeUndefined();
  });
});
