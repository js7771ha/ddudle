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

describe('boards', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('boards-e2e');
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

  it('returns only active public boards to anonymous readers', async () => {
    await prisma.board.create({
      data: {
        slug: 'free',
        name: 'Free Board',
        sortOrder: 2,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    await prisma.board.create({
      data: {
        slug: 'notice',
        name: 'Notice Board',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'REAL_NAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    await prisma.board.create({
      data: {
        slug: 'members',
        name: 'Members Only',
        sortOrder: 3,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'VERIFIED_MEMBER',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    await prisma.board.create({
      data: {
        slug: 'archived',
        name: 'Archived',
        isActive: false,
        sortOrder: 4,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    const response = await request(app.getHttpServer()).get('/boards');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: [
        {
          id: expect.any(Number),
          slug: 'notice',
          name: 'Notice Board',
          depth: 1,
          pathSlug: 'notice',
          hasChildren: false,
          sortOrder: 1,
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          identityMode: 'REAL_NAME',
        },
        {
          id: expect.any(Number),
          slug: 'free',
          name: 'Free Board',
          depth: 1,
          pathSlug: 'free',
          hasChildren: false,
          sortOrder: 2,
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          identityMode: 'NICKNAME',
        },
      ],
    });
  });

  it('returns capped public board page data with newest posts first and ad policy', async () => {
    const board = await prisma.board.create({
      data: {
        slug: 'free-detail',
        name: 'Free Detail',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: true,
            postTopAd: false,
            postBottomAd: false,
          },
        },
      },
    });

    const author = await prisma.user.create({
      data: {
        email: 'board-detail@example.com',
        nickname: 'board-detail-author',
        passwordHash: 'salt:hash',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    for (let index = 0; index < 25; index += 1) {
      const post = await prisma.post.create({
        data: {
          boardId: board.id,
          authorId: author.id,
          title: `Post ${index}`,
          contentMarkdown: `Content ${index}`,
          createdAt: new Date(Date.UTC(2026, 3, 16, 0, index, 0)),
        },
      });

      await prisma.comment.create({
        data: {
          postId: post.id,
          authorId: author.id,
          contentMarkdown: `Comment ${index}`,
          createdAt: new Date(Date.UTC(2026, 3, 16, 1, index, 0)),
        },
      });
    }

    const response = await request(app.getHttpServer()).get('/boards/free-detail');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      board: {
        id: board.id,
        slug: 'free-detail',
        name: 'Free Detail',
        depth: 1,
        pathSlug: 'free-detail',
        identityMode: 'NICKNAME',
        writeRule: 'VERIFIED_MEMBER',
        hasChildren: false,
      },
      children: [],
      posts: expect.any(Array),
      adPolicy: {
        boardSlug: 'free-detail',
        boardTopAd: true,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      },
    });
    expect(response.body.posts).toHaveLength(20);
    expect(response.body.posts[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        title: 'Post 24',
        authorName: 'board-detail-author',
        commentCount: 1,
      }),
    );
    expect(response.body.posts.at(-1)).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        title: 'Post 5',
      }),
    );
  });

  it('masks author names on public anonymous boards', async () => {
    const board = await prisma.board.create({
      data: {
        slug: 'anon-board',
        name: 'Anonymous Board',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    const author = await prisma.user.create({
      data: {
        email: 'anon-board-author@example.com',
        nickname: 'secret-nickname',
        passwordHash: 'salt:hash',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    await prisma.post.create({
      data: {
        boardId: board.id,
        authorId: author.id,
        title: 'Anonymous post',
        contentMarkdown: 'content',
      },
    });

    const response = await request(app.getHttpServer()).get('/boards/anon-board');

    expect(response.status).toBe(200);
    expect(response.body.posts[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        title: 'Anonymous post',
        authorName: '익명',
      }),
    );
  });
});
