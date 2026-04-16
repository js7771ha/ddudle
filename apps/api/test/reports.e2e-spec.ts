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
      data: {
        slug: 'report-board',
        name: 'Report Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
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
      .set('x-user-id', reporter.id)
      .send({
        targetType: 'POST',
        targetId: post.id,
        reason: 'spam',
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        reporterId: reporter.id,
        targetType: 'POST',
        targetId: post.id,
        reason: 'spam',
        status: 'OPEN',
      }),
    );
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
