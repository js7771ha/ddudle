import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { UserStatus } from '@prisma/client';
import { mkdir, writeFile } from 'node:fs/promises';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { asHeaderId } from './id-helpers';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('uploads', () => {
  jest.setTimeout(30_000);
  const interimActorHeaderEnv = 'ALLOW_INTERIM_USER_ID_HEADER';
  const uploadsBaseUrlEnv = 'UPLOADS_PUT_BASE_URL';
  const uploadsStorageDirEnv = 'UPLOADS_STORAGE_DIR';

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
    delete process.env[uploadsStorageDirEnv];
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
      .set('x-user-id', asHeaderId(user.id))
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
          /^https:\/\/uploads\.example\.test\/presign\/attachments\/.+\.png$/,
        ),
        headers: {
          'content-type': 'image/png',
        },
        expiresInSeconds: 900,
      }),
    );
    expect(response.body.objectKey).toMatch(/^attachments\/.+\.png$/);
  });

  it('rejects spoofed upload headers unless interim header mode is enabled', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-spoofed');
    process.env[uploadsBaseUrlEnv] = 'https://uploads.example.test/presign';

    const response = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(401);
  });

  it('creates a presigned upload through the cookie-backed session flow', async () => {
    const suffix = Date.now().toString().slice(-6);
    const credentials = {
      email: `upload-cookie-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `uc${suffix}`,
    };
    process.env[uploadsBaseUrlEnv] = 'https://uploads.example.test/presign';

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

    const response = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('Cookie', verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie'])
      .send({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        objectKey: expect.stringMatching(/^[^/]+\/.+\.png$/),
        method: 'PUT',
      }),
    );
  });

  it('rejects unsupported mime types and oversize payloads', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-invalid');
    process.env[interimActorHeaderEnv] = 'true';
    process.env[uploadsBaseUrlEnv] = 'https://uploads.example.test/presign';

    const mimeResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        filename: 'document.pdf',
        mimeType: 'application/pdf',
        size: 1024,
      });

    const sizeResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', asHeaderId(user.id))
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
      .set('x-user-id', asHeaderId(user.id))
      .send({
        filename: 'payload.exe',
        mimeType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('unsupported image file extension');
  });

  it('defaults to the same-origin upload path while keeping unattached bytes private', async () => {
    const suffix = Date.now().toString().slice(-6);
    const credentials = {
      email: `upload-default-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `ud${suffix}`,
    };
    const uploadBody = Buffer.from('fake-image');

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

    const cookieHeader = verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie'];
    const presignResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('Cookie', cookieHeader)
      .send({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: uploadBody.length,
      });

    expect(presignResponse.status).toBe(201);
    expect(presignResponse.body.uploadUrl).toBe(`/uploads/${presignResponse.body.objectKey}`);

    const putResponse = await request(app.getHttpServer())
      .put(presignResponse.body.uploadUrl)
      .set('Cookie', cookieHeader)
      .set('content-type', 'image/png')
      .send(uploadBody);

    expect(putResponse.status).toBe(200);
    expect(putResponse.body).toEqual({ ok: true });

    const getResponse = await request(app.getHttpServer()).get(presignResponse.body.uploadUrl);

    expect(getResponse.status).toBe(404);

    const previewResponse = await request(app.getHttpServer())
      .get(presignResponse.body.uploadUrl)
      .set('Cookie', cookieHeader);

    expect(previewResponse.status).toBe(200);
    expect(previewResponse.headers['content-type']).toContain('image/png');
    expect(Buffer.compare(previewResponse.body as Buffer, uploadBody)).toBe(0);
  });

  it('rejects direct attachment uploads when no presign grant exists', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-no-grant');
    process.env[interimActorHeaderEnv] = 'true';

    const response = await request(app.getHttpServer())
      .put('/uploads/attachments/no-grant.png')
      .set('x-user-id', asHeaderId(user.id))
      .set('content-type', 'image/png')
      .send(Buffer.from('unauthorized'));

    expect(response.status).toBe(404);
    expect(response.body.message).toContain('upload grant');
  });

  it('rejects overwriting an already uploaded attachment', async () => {
    const user = await createUser(prisma, UserStatus.ACTIVE, 'uploader-overwrite');
    process.env[interimActorHeaderEnv] = 'true';

    const presignResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        filename: 'overwrite.png',
        mimeType: 'image/png',
        size: 1024,
      })
      .expect(201);

    await request(app.getHttpServer())
      .put(`/uploads/${presignResponse.body.objectKey}`)
      .set('x-user-id', asHeaderId(user.id))
      .set('content-type', 'image/png')
      .send(Buffer.from('first-write'))
      .expect(200);

    const secondWrite = await request(app.getHttpServer())
      .put(`/uploads/${presignResponse.body.objectKey}`)
      .set('x-user-id', asHeaderId(user.id))
      .set('content-type', 'image/png')
      .send(Buffer.from('second-write'));

    expect(secondWrite.status).toBe(404);
    expect(secondWrite.body.message).toContain('upload grant');
  });

  it('keeps unattached uploads private while still allowing the authenticated uploader to preview them', async () => {
    const suffix = Date.now().toString().slice(-6);
    const credentials = {
      email: `upload-private-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `up${suffix}`,
    };
    const uploadBody = Buffer.from('private-image');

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

    const cookieHeader = verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie'];
    const presignResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('Cookie', cookieHeader)
      .send({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: uploadBody.length,
      })
      .expect(201);

    await request(app.getHttpServer())
      .put(presignResponse.body.uploadUrl)
      .set('Cookie', cookieHeader)
      .set('content-type', 'image/png')
      .send(uploadBody)
      .expect(200);

    await request(app.getHttpServer())
      .get(presignResponse.body.uploadUrl)
      .expect(404);

    const previewResponse = await request(app.getHttpServer())
      .get(presignResponse.body.uploadUrl)
      .set('Cookie', cookieHeader)
      .expect(200);

    expect(previewResponse.headers['content-type']).toContain('image/png');
    expect(Buffer.compare(previewResponse.body as Buffer, uploadBody)).toBe(0);
  });

  it('serves attachments only when they are referenced by content on a public board', async () => {
    const uploadUser = await createUser(prisma, UserStatus.ACTIVE, 'uploader-visibility');
    process.env[interimActorHeaderEnv] = 'true';

    const presignResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', asHeaderId(uploadUser.id))
      .send({
        filename: 'visible.png',
        mimeType: 'image/png',
        size: 1024,
      })
      .expect(201);

    await request(app.getHttpServer())
      .put(`/uploads/${presignResponse.body.objectKey}`)
      .set('x-user-id', asHeaderId(uploadUser.id))
      .set('content-type', 'image/png')
      .send(Buffer.from('shared-image'))
      .expect(200);

    const publicBoard = await prisma.board.create({
      data: rootBoardInput({
        slug: `public-uploads-${Date.now()}`,
        name: 'Public Uploads',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });
    const privateBoard = await prisma.board.create({
      data: rootBoardInput({
        slug: `private-uploads-${Date.now()}`,
        name: 'Private Uploads',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'VERIFIED_MEMBER',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    await prisma.post.create({
      data: {
        boardId: publicBoard.id,
        authorId: uploadUser.id,
        title: 'Visible attachment post',
        contentMarkdown: 'public attachment',
        imageObjectKeys: [presignResponse.body.objectKey],
      },
    });

    const publicAttachmentResponse = await request(app.getHttpServer())
      .get(`/uploads/${presignResponse.body.objectKey}`)
      .expect(200);

    expect(publicAttachmentResponse.headers['content-type']).toContain('image/png');

    const hiddenPresignResponse = await request(app.getHttpServer())
      .post('/uploads/presign')
      .set('x-user-id', asHeaderId(uploadUser.id))
      .send({
        filename: 'hidden-proof.png',
        mimeType: 'image/png',
        size: 1024,
      })
      .expect(201);

    const hiddenKey = hiddenPresignResponse.body.objectKey;
    await request(app.getHttpServer())
      .put(`/uploads/${hiddenKey}`)
      .set('x-user-id', asHeaderId(uploadUser.id))
      .set('content-type', 'image/png')
      .send(Buffer.from('hidden-image'))
      .expect(200);

    await prisma.post.create({
      data: {
        boardId: privateBoard.id,
        authorId: uploadUser.id,
        title: 'Hidden attachment post',
        contentMarkdown: 'private attachment',
        imageObjectKeys: [hiddenKey],
      },
    });

    await request(app.getHttpServer())
      .get(`/uploads/${hiddenKey}`)
      .expect(404);
  });

  it('serves legacy object keys referenced by public content', async () => {
    const uploadUser = await createUser(prisma, UserStatus.ACTIVE, 'uploader-legacy');
    const storageDir = `/tmp/ddudle-uploads-legacy-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const legacyKey = 'posts/legacy-proof.png';
    const uploadBody = Buffer.from('legacy-image');
    process.env[uploadsStorageDirEnv] = storageDir;

    await mkdir(`${storageDir}/posts`, { recursive: true });
    await Promise.all([
      writeFile(`${storageDir}/${legacyKey}`, uploadBody),
      writeFile(
        `${storageDir}/${legacyKey}.metadata.json`,
        JSON.stringify({
          contentType: 'image/png',
          ownerId: asHeaderId(uploadUser.id),
        }),
      ),
    ]);

    const publicBoard = await prisma.board.create({
      data: rootBoardInput({
        slug: `legacy-uploads-${Date.now()}`,
        name: 'Legacy Uploads',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    await prisma.post.create({
      data: {
        boardId: publicBoard.id,
        authorId: uploadUser.id,
        title: 'Legacy attachment post',
        contentMarkdown: 'legacy attachment',
        imageObjectKeys: [legacyKey],
      },
    });

    const response = await request(app.getHttpServer()).get(`/uploads/${legacyKey}`);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('image/png');
    expect(Buffer.compare(response.body as Buffer, uploadBody)).toBe(0);
  });
});

function rootBoardInput(
  data: Omit<Prisma.BoardUncheckedCreateInput, 'depth' | 'parentId' | 'pathSlug'>,
): Prisma.BoardUncheckedCreateInput {
  return {
    ...data,
    depth: 1,
    parentId: null,
    pathSlug: data.slug,
  };
}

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
