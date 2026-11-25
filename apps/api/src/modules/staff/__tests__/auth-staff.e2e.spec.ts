import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../../../app.module';
import { PasswordHasherPort } from '../../../common/application/ports/password-hasher.port';
import { generateUuidV7 } from '../../../common/domain/uuid';
import { DomainExceptionFilter } from '../../../common/infrastructure/http/domain-exception.filter';
import { ResponseInterceptor } from '../../../common/infrastructure/http/response.interceptor';
import { DrizzleService } from '../../../infrastructure/database/drizzle.service';
import { users } from '../../../infrastructure/database/schema';

describe('Auth & Staff Integration (PostgreSQL + HTTP Guards)', () => {
  let app: INestApplication;
  let drizzle: DrizzleService;
  const testAdminEmail = `admin.e2e.${Date.now()}@alexjoyeria.com`;
  const testAdminPassword = 'E2eAdminPass1';
  const testSellerEmail = `seller.e2e.${Date.now()}@alexjoyeria.com`;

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
    const adminHash = await hasher.hash(testAdminPassword);
    await drizzle.db.insert(users).values({
      id: generateUuidV7(),
      email: testAdminEmail,
      passwordHash: adminHash,
      fullName: 'Admin E2E Auth',
      role: 'ADMIN',
      isActive: true,
      mustChangePassword: false,
      tokenVersion: 1,
    });
  });

  afterAll(async () => {
    if (drizzle) {
      await drizzle.db
        .delete(users)
        .where(
          sql`LOWER(${users.email}) IN (${testAdminEmail}, ${testSellerEmail})`,
        );
    }
    if (app) {
      await app.close();
    }
  });

  it('enforces onboarding, RBAC, immutable email, and immediate deactivation revocation', async () => {
    const adminAgent = request.agent(app.getHttpServer());
    const sellerAgent = request.agent(app.getHttpServer());

    // 1. Ephemeral E2E Admin logs in
    const adminLogin = await adminAgent
      .post('/api/v1/auth/login')
      .send({
        email: testAdminEmail,
        password: testAdminPassword,
      })
      .expect(200);

    expect(adminLogin.body.data.user.role).toBe('ADMIN');
    expect(adminLogin.headers['set-cookie']).toBeDefined();

    // 2. Admin creates a new SELLER with initial password
    const createRes = await adminAgent
      .post('/api/v1/staff')
      .send({
        email: testSellerEmail,
        fullName: 'Vendedor E2E',
        role: 'SELLER',
        initialPassword: 'InitialPass1',
      })
      .expect(201);

    const sellerId = createRes.body.data.id as string;
    expect(createRes.body.data.mustChangePassword).toBe(true);

    // 3. Seller logs in -> mustChangePassword blocks /profile until changed
    const sellerLogin = await sellerAgent
      .post('/api/v1/auth/login')
      .send({
        email: testSellerEmail,
        password: 'InitialPass1',
      })
      .expect(200);
    expect(sellerLogin.body.data.user.mustChangePassword).toBe(true);

    await sellerAgent.get('/api/v1/profile').expect(403);

    // 4. Seller completes initial password change
    const changeRes = await sellerAgent
      .post('/api/v1/auth/change-initial-password')
      .send({
        newPassword: 'UpdatedSellerPass2',
        confirmPassword: 'UpdatedSellerPass2',
      })
      .expect(200);
    expect(changeRes.body.data.user.mustChangePassword).toBe(false);

    // 5. Seller can now read /profile, cannot re-run change-initial-password (403), cannot access /staff (403), cannot mutate email (400)
    await sellerAgent.get('/api/v1/profile').expect(200);
    await sellerAgent
      .post('/api/v1/auth/change-initial-password')
      .send({
        newPassword: 'HijackedPassword1',
        confirmPassword: 'HijackedPassword1',
      })
      .expect(403);
    await sellerAgent.get('/api/v1/staff').expect(403);
    await sellerAgent
      .patch('/api/v1/profile')
      .send({
        fullName: 'Intentando Cambiar Email',
        email: 'hack@alexjoyeria.com',
      })
      .expect(400);

    // Partial profile update preserves personal fields when updating password separately
    const personalUpdate = await sellerAgent
      .patch('/api/v1/profile')
      .send({
        fullName: 'Vendedor E2E Actualizado',
        phone: '+591 70001111',
      })
      .expect(200);
    expect(personalUpdate.body.data.fullName).toBe('Vendedor E2E Actualizado');
    expect(personalUpdate.body.data.phone).toBe('+591 70001111');

    const expectClearedSessionCookies = (
      setCookieHeader: string[] | string | undefined,
    ): void => {
      const cookies = Array.isArray(setCookieHeader)
        ? setCookieHeader
        : setCookieHeader
          ? [setCookieHeader]
          : [];
      expect(
        cookies.some((cookie) => cookie.startsWith('aj_access_token=;')),
      ).toBe(true);
      expect(
        cookies.some((cookie) => cookie.startsWith('aj_refresh_token=;')),
      ).toBe(true);
    };

    const missingTokenRes = await request(app.getHttpServer())
      .get('/api/v1/profile')
      .expect(401);
    expect(missingTokenRes.body.error.code).toBe('ACCESS_TOKEN_MISSING');
    expect(missingTokenRes.headers['set-cookie']).toBeUndefined();

    const staleSellerAgent = request.agent(app.getHttpServer());
    await staleSellerAgent
      .post('/api/v1/auth/login')
      .send({
        email: testSellerEmail,
        password: 'UpdatedSellerPass2',
      })
      .expect(200);

    await sellerAgent.patch('/api/v1/profile').send({}).expect(400);

    const passwordOnlyUpdate = await sellerAgent
      .patch('/api/v1/profile')
      .send({
        currentPassword: 'UpdatedSellerPass2',
        newPassword: 'UpdatedSellerPass3',
        confirmPassword: 'UpdatedSellerPass3',
      })
      .expect(200);
    expect(passwordOnlyUpdate.body.data.fullName).toBe(
      'Vendedor E2E Actualizado',
    );
    expect(passwordOnlyUpdate.body.data.phone).toBe('+591 70001111');

    // Stale token version must be rejected with SESSION_REVOKED and clear session cookies
    const revokedRes = await staleSellerAgent
      .get('/api/v1/profile')
      .expect(401);
    expect(revokedRes.body.error.code).toBe('SESSION_REVOKED');
    expectClearedSessionCookies(revokedRes.headers['set-cookie']);

    // 6. Admin deactivates seller -> seller's unexpired JWT is blocked IMMEDIATELY and clears cookies
    await adminAgent
      .patch(`/api/v1/staff/${sellerId}/status`)
      .send({ isActive: false })
      .expect(200);

    const deactivatedRes = await sellerAgent
      .get('/api/v1/profile')
      .expect(401);
    expect(deactivatedRes.body.error.code).toBe('USER_INACTIVE');
    expectClearedSessionCookies(deactivatedRes.headers['set-cookie']);
  });
});
