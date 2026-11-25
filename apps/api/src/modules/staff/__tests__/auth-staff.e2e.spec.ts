import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../../../app.module';
import { DomainExceptionFilter } from '../../../common/infrastructure/http/domain-exception.filter';
import { ResponseInterceptor } from '../../../common/infrastructure/http/response.interceptor';
import { DrizzleService } from '../../../infrastructure/database/drizzle.service';
import { users } from '../../../infrastructure/database/schema';

describe('Auth & Staff Integration (PostgreSQL + HTTP Guards)', () => {
  let app: INestApplication;
  let drizzle: DrizzleService;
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
  });

  afterAll(async () => {
    if (drizzle) {
      await drizzle.db
        .delete(users)
        .where(sql`LOWER(${users.email}) = ${testSellerEmail}`);
    }
    if (app) {
      await app.close();
    }
  });

  it('enforces onboarding, RBAC, immutable email, and immediate deactivation revocation', async () => {
    const adminAgent = request.agent(app.getHttpServer());
    const sellerAgent = request.agent(app.getHttpServer());

    // 1. Seeded Admin logs in
    const adminLogin = await adminAgent
      .post('/api/v1/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL ?? 'admin@alexjoyeria.com',
        password: process.env.ADMIN_INITIAL_PASSWORD ?? 'AdminJoyeria2026!',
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

    // 6. Admin deactivates seller -> seller's unexpired JWT is blocked IMMEDIATELY
    await adminAgent
      .patch(`/api/v1/staff/${sellerId}/status`)
      .send({ isActive: false })
      .expect(200);

    await sellerAgent.get('/api/v1/profile').expect(401);
  });
});
