import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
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
        nickname: true,
        passwordHash: true,
        status: true,
      },
    });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('pending_verification');
    expect(storedUser).toEqual({
      email,
      nickname: `user${suffix}`,
      passwordHash: expect.any(String),
      status: 'PENDING_VERIFICATION',
    });
    expect(storedUser?.passwordHash).not.toBe(password);
    expect(storedUser?.passwordHash).toContain(':');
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
});
