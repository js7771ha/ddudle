import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { asExternalId } from './id-helpers';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('auth registration', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('auth-e2e');
    process.env.DATABASE_URL = databaseUrl;
    prepareDatabase(process.env.DATABASE_URL);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app?.close();
    cleanupDatabases();
  });

  it('creates a pending_verification user', async () => {
    const suffix = Date.now();
    const email = `user-${suffix}@example.com`;
    const password = 'Password123!';
    const response = await request(app.getHttpServer()).post('/auth/register').send({
      email,
      password,
      nickname: `user${suffix}`,
    });

    const storedUser = await prisma.user.findUnique({
      where: { email },
      select: {
        email: true,
        id: true,
        nickname: true,
        passwordHash: true,
        status: true,
      },
    });
    const verificationArtifact = storedUser
      ? await prisma.emailVerificationToken.findUnique({
          where: { userId: storedUser.id },
          select: {
            tokenHash: true,
            consumedAt: true,
          },
        })
      : null;

    expect(response.status).toBe(201);
    expect(response.body.id).toBe(asExternalId(storedUser!.id));
    expect(response.body.status).toBe('pending_verification');
    expect(response.body.verificationToken).toEqual(expect.any(String));
    expect(storedUser).toEqual({
      id: expect.anything(),
      email,
      nickname: `user${suffix}`,
      passwordHash: expect.any(String),
      status: 'PENDING_VERIFICATION',
    });
    expect(typeof storedUser?.id).toBe('bigint');
    expect(storedUser?.passwordHash).not.toBe(password);
    expect(storedUser?.passwordHash).toContain(':');
    expect(verificationArtifact).toEqual({
      tokenHash: expect.any(String),
      consumedAt: null,
    });
  });

  it('rejects an invalid registration payload', async () => {
    const response = await request(app.getHttpServer()).post('/auth/register').send({
      email: 'not-an-email',
      password: 'short',
      nickname: '',
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('email'),
        expect.stringContaining('password'),
        expect.stringContaining('nickname'),
      ]),
    );
  });

  it('rejects duplicate email and nickname conflicts', async () => {
    const suffix = Date.now();
    const initialPayload = {
      email: `dupe-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `dupe${suffix}`,
    };

    await request(app.getHttpServer()).post('/auth/register').send(initialPayload).expect(201);

    const duplicateEmailResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: initialPayload.email,
        password: 'Password123!',
        nickname: `other${suffix}`,
      });

    const duplicateNicknameResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `other-${suffix}@example.com`,
        password: 'Password123!',
        nickname: initialPayload.nickname,
      });

    expect(duplicateEmailResponse.status).toBe(409);
    expect(duplicateNicknameResponse.status).toBe(409);
  });

  it('creates a cookie-backed session and resolves auth/me after login', async () => {
    const suffix = Date.now();
    const credentials = {
      email: `login-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `login${suffix}`,
    };

    await request(app.getHttpServer()).post('/auth/register').send(credentials).expect(201);

    const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });
    const sessionRecord = await prisma.userSession.findFirst({
      where: {
        user: {
          email: credentials.email,
        },
      },
      select: {
        tokenHash: true,
        revokedAt: true,
      },
    });

    expect(loginResponse.status).toBe(201);
    expect(loginResponse.headers['set-cookie']).toEqual(
      expect.arrayContaining([expect.stringContaining('ddudle_session=')]),
    );
    expect(sessionRecord).toEqual({
      tokenHash: expect.any(String),
      revokedAt: null,
    });

    const meResponse = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', loginResponse.headers['set-cookie']);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        nickname: credentials.nickname,
        status: 'pending_verification',
        permissions: [],
      }),
    );
  });

  it('revokes the stored session on logout', async () => {
    const suffix = Date.now();
    const credentials = {
      email: `logout-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `logout${suffix}`,
    };

    await request(app.getHttpServer()).post('/auth/register').send(credentials).expect(201);

    const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    const logoutResponse = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', loginResponse.headers['set-cookie']);

    expect(logoutResponse.status).toBe(201);

    const meAfterLogoutResponse = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', loginResponse.headers['set-cookie']);

    expect(meAfterLogoutResponse.status).toBe(401);
  });

  it('upgrades the logged-in member to active via verify-email with a stored artifact', async () => {
    const suffix = Date.now();
    const credentials = {
      email: `verify-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `verify${suffix}`,
    };

    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(credentials)
      .expect(201);

    const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    const verifyResponse = await request(app.getHttpServer())
      .post('/auth/verify-email')
      .set('Cookie', loginResponse.headers['set-cookie'])
      .send({
        token: registerResponse.body.verificationToken,
      });

    expect(verifyResponse.status).toBe(201);
    expect(verifyResponse.body).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        nickname: credentials.nickname,
        status: 'active',
      }),
    );

    const meResponse = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie']);
    const storedUser = await prisma.user.findUnique({
      where: { email: credentials.email },
      select: {
        emailVerifiedAt: true,
        status: true,
      },
    });

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.status).toBe('active');
    expect(storedUser).toEqual({
      emailVerifiedAt: expect.any(Date),
      status: 'ACTIVE',
    });
  });

  it('rejects verify-email when the artifact token is missing', async () => {
    const suffix = Date.now();
    const credentials = {
      email: `missing-token-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `missing${suffix}`,
    };

    await request(app.getHttpServer()).post('/auth/register').send(credentials).expect(201);

    const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    const verifyResponse = await request(app.getHttpServer())
      .post('/auth/verify-email')
      .set('Cookie', loginResponse.headers['set-cookie']);

    expect(verifyResponse.status).toBe(400);
  });
});
