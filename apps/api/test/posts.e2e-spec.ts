import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { UserStatus } from '@prisma/client';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('posts and comments', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('posts-e2e');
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

  it('rejects post creation for unauthenticated users', async () => {
    await createBoard(prisma, 'free-anon');

    const response = await request(app.getHttpServer())
      .post('/boards/free-anon/posts')
      .send({
        title: 'hello',
        contentMarkdown: '# hello',
      });

    expect(response.status).toBe(401);
  });

  it('rejects post creation for pending users on verified-member boards', async () => {
    await createBoard(prisma, 'verified-only');
    const user = await createUser(prisma, UserStatus.PENDING_VERIFICATION, 'pending');

    const response = await request(app.getHttpServer())
      .post('/boards/verified-only/posts')
      .set('x-user-id', user.id)
      .send({
        title: 'hello',
        contentMarkdown: '# hello',
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toContain('verified');
  });

  it('allows verified members to create posts and comments when board policy permits writing', async () => {
    await createBoard(prisma, 'free-verified');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'writer');

    const postResponse = await request(app.getHttpServer())
      .post('/boards/free-verified/posts')
      .set('x-user-id', user.id)
      .send({
        title: 'First post',
        contentMarkdown: '# hello',
      });

    expect(postResponse.status).toBe(201);
    expect(postResponse.body).toEqual(
      expect.objectContaining({
        title: 'First post',
        contentMarkdown: '# hello',
        authorId: user.id,
      }),
    );

    const commentResponse = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('x-user-id', user.id)
      .send({
        contentMarkdown: 'nice post',
      });

    expect(commentResponse.status).toBe(201);
    expect(commentResponse.body).toEqual(
      expect.objectContaining({
        postId: postResponse.body.id,
        authorId: user.id,
        contentMarkdown: 'nice post',
      }),
    );
  });
});

async function createBoard(prisma: PrismaService, slug: string) {
  return prisma.board.create({
    data: {
      slug,
      name: `${slug} board`,
      policy: {
        create: {
          identityMode: 'NICKNAME',
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
        },
      },
    },
  });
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
