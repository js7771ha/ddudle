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
    const response = await request(app.getHttpServer()).post('/auth/register').send({
      email,
      password: 'Password123!',
      nickname: `user${suffix}`,
    });

    const storedUser = await prisma.user.findUnique({
      where: { email },
      select: {
        email: true,
        nickname: true,
        status: true,
      },
    });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('pending_verification');
    expect(storedUser).toEqual({
      email,
      nickname: `user${suffix}`,
      status: 'PENDING_VERIFICATION',
    });
  });
});
