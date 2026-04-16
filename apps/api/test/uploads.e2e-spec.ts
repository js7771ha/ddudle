import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('uploads', () => {
  jest.setTimeout(30_000);
  const interimActorHeaderEnv = 'ALLOW_INTERIM_USER_ID_HEADER';
  const uploadsBaseUrlEnv = 'UPLOADS_PUT_BASE_URL';

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('uploads-e2e');
    process.env.DATABASE_URL = databaseUrl;
    prepareDatabase(process.env.DATABASE_URL);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterEach(() => {
    delete process.env[interimActorHeaderEnv];
    delete process.env[uploadsBaseUrlEnv];
  });

  afterAll(async () => {
    await app?.close();
    cleanupDatabases();
  });

  it('creates a presigned upload when storage is configured', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-ok');
    process.env[interimActorHeaderEnv] = 'true';
    process.env[uploadsBaseUrlEnv] = 'https://uploads.example.test/presign';

    const response = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', user.id)
      .send({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        method: 'PUT',
        uploadUrl: expect.stringMatching(
          new RegExp(`^https://uploads\\.example\\.test/presign/${user.id}/.+\\.png$`),
        ),
        headers: {
          'content-type': 'image/png',
        },
        expiresInSeconds: 900,
      }),
    );
  });

  it('rejects unsupported mime types and oversize payloads', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-invalid');
    process.env[interimActorHeaderEnv] = 'true';
    process.env[uploadsBaseUrlEnv] = 'https://uploads.example.test/presign';

    const mimeResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', user.id)
      .send({
        filename: 'document.pdf',
        mimeType: 'application/pdf',
        size: 1024,
      });

    const sizeResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', user.id)
      .send({
        filename: 'big.png',
        mimeType: 'image/png',
        size: 10 * 1024 * 1024 + 1,
      });

    expect(mimeResponse.status).toBe(400);
    expect(mimeResponse.body.message).toContain('unsupported image mime type');
    expect(sizeResponse.status).toBe(400);
    expect(sizeResponse.body.message).toEqual(
      expect.arrayContaining([expect.stringContaining('greater than 10485760')]),
    );
  });

  it('rejects files whose extension does not match the allowed image types', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-bad-extension');
    process.env[interimActorHeaderEnv] = 'true';
    process.env[uploadsBaseUrlEnv] = 'https://uploads.example.test/presign';

    const response = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', user.id)
      .send({
        filename: 'payload.exe',
        mimeType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('unsupported image file extension');
  });

  it('fails fast when upload storage is not configured', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-missing-config');
    process.env[interimActorHeaderEnv] = 'true';

    const response = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', user.id)
      .send({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(500);
    expect(response.body.message).toContain('upload storage is not configured');
  });
});

async function createUser(prisma: PrismaService, status: UserStatus, nicknamePrefix: string) {
  const suffix = `${nicknamePrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return prisma.user.create({
    data: {
      email: `${suffix}@example.com`,
      nickname: suffix,
      passwordHash: 'salt:hash',
      status,
      emailVerifiedAt: status === UserStatus.ACTIVE ? new Date() : null,
    },
  });
}
