import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { UserStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { asExternalId, asHeaderId } from './id-helpers';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('reports', () => {
  jest.setTimeout(30_000);
  const interimActorHeaderEnv = 'ALLOW_INTERIM_USER_ID_HEADER';

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('reports-e2e');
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
  });

  afterAll(async () => {
    await app?.close();
    cleanupDatabases();
  });

  it('creates a post report for a verified member', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
        slug: 'report-board',
        name: 'Report Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const author = await createUser(prisma, UserStatus.ACTIVE, 'reported-author');
    const reporter = await createUser(prisma, UserStatus.ACTIVE, 'reporter');
    const post = await prisma.post.create({
      data: {
        boardId: board.id,
        authorId: author.id,
        title: 'Reported post',
        contentMarkdown: 'spam content',
      },
    });

    process.env[interimActorHeaderEnv] = 'true';

    const response = await request(app.getHttpServer())
      .post('/reports')
      .set('x-user-id', asHeaderId(reporter.id))
      .send({
        targetType: 'POST',
        targetId: asExternalId(post.id),
        reason: 'spam',
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        reporterId: asExternalId(reporter.id),
        targetType: 'POST',
        targetId: asExternalId(post.id),
        reason: 'spam',
        status: 'OPEN',
      }),
    );
  });

  it('rejects spoofed report headers unless interim header mode is enabled', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
        slug: 'report-header-board',
        name: 'Report Header Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const author = await createUser(prisma, UserStatus.ACTIVE, 'reported-header-author');
    const reporter = await createUser(prisma, UserStatus.ACTIVE, 'report-header');
    const post = await prisma.post.create({
      data: {
        boardId: board.id,
        authorId: author.id,
        title: 'Reported header post',
        contentMarkdown: 'spam content',
      },
    });

    const response = await request(app.getHttpServer())
      .post('/reports')
      .set('x-user-id', asHeaderId(reporter.id))
      .send({
        targetType: 'POST',
        targetId: asExternalId(post.id),
        reason: 'spam',
      });

    expect(response.status).toBe(401);
  });

  it('creates a report through the cookie-backed session flow', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
        slug: 'report-cookie-board',
        name: 'Report Cookie Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const author = await createUser(prisma, UserStatus.ACTIVE, 'reported-cookie-author');
    const suffix = Date.now().toString().slice(-6);
    const credentials = {
      email: `report-cookie-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `rc${suffix}`,
    };
    const post = await prisma.post.create({
      data: {
        boardId: board.id,
        authorId: author.id,
        title: 'Reported cookie post',
        contentMarkdown: 'spam content',
      },
    });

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
      .post('/reports')
      .set('Cookie', verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie'])
      .send({
        targetType: 'POST',
        targetId: asExternalId(post.id),
        reason: 'abuse',
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        targetType: 'POST',
        targetId: asExternalId(post.id),
        reason: 'abuse',
        status: 'OPEN',
      }),
    );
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
