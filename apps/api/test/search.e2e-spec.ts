import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AccessRule, IdentityMode, UserStatus, WriteAccessRule } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('search', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('search-e2e');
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

  it('searches title, markdown body, and nickname across public boards only', async () => {
    const publicBoard = await createBoard(prisma, 'search-public', AccessRule.PUBLIC);
    const privateBoard = await createBoard(prisma, 'search-private', AccessRule.VERIFIED_MEMBER);
    const inactiveBoard = await createBoard(prisma, 'search-inactive', AccessRule.PUBLIC, false);
    const anonymousBoard = await createBoard(
      prisma,
      'search-anonymous',
      AccessRule.PUBLIC,
      true,
      IdentityMode.PUBLIC_ANONYMOUS,
    );

    const titleAuthor = await createUser(prisma, 'search-title');
    const bodyAuthor = await createUser(prisma, 'search-body');
    const nicknameAuthor = await createUser(prisma, 'hello-writer');
    const hiddenAuthor = await createUser(prisma, 'search-hidden');
    const anonymousAuthor = await createUser(prisma, 'secret-anon');
    const anonymousNicknameAuthor = await createUser(prisma, 'hello-anonymous');

    await prisma.post.create({
      data: {
        boardId: publicBoard.id,
        authorId: titleAuthor.id,
        title: 'hello from the title',
        contentMarkdown: 'irrelevant body',
      },
    });

    await prisma.post.create({
      data: {
        boardId: publicBoard.id,
        authorId: bodyAuthor.id,
        title: 'body match',
        contentMarkdown: 'This markdown body says hello to everyone.',
      },
    });

    await prisma.post.create({
      data: {
        boardId: publicBoard.id,
        authorId: nicknameAuthor.id,
        title: 'nickname match',
        contentMarkdown: 'author nickname should match search',
      },
    });

    await prisma.post.create({
      data: {
        boardId: privateBoard.id,
        authorId: hiddenAuthor.id,
        title: 'hello from a private board',
        contentMarkdown: 'should be hidden',
      },
    });

    await prisma.post.create({
      data: {
        boardId: inactiveBoard.id,
        authorId: hiddenAuthor.id,
        title: 'hello from an inactive board',
        contentMarkdown: 'should also stay hidden',
      },
    });

    await prisma.post.create({
      data: {
        boardId: anonymousBoard.id,
        authorId: anonymousAuthor.id,
        title: 'hello from an anonymous board',
        contentMarkdown: 'still visible, but anonymized',
      },
    });

    await prisma.post.create({
      data: {
        boardId: anonymousBoard.id,
        authorId: anonymousNicknameAuthor.id,
        title: 'anonymous nickname only',
        contentMarkdown: 'should not match by nickname',
      },
    });

    const response = await request(app.getHttpServer()).get('/search?q=hello');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: expect.arrayContaining([
        expect.objectContaining({
          title: 'hello from the title',
          authorName: titleAuthor.nickname,
          board: {
            slug: 'search-public',
            name: 'search-public board',
          },
        }),
        expect.objectContaining({
          title: 'body match',
          authorName: bodyAuthor.nickname,
          board: {
            slug: 'search-public',
            name: 'search-public board',
          },
        }),
        expect.objectContaining({
          title: 'nickname match',
          authorName: nicknameAuthor.nickname,
          board: {
            slug: 'search-public',
            name: 'search-public board',
          },
        }),
        expect.objectContaining({
          title: 'hello from an anonymous board',
          authorName: '익명',
          board: {
            slug: 'search-anonymous',
            name: 'search-anonymous board',
          },
        }),
      ]),
    });
    expect(response.body.items).toHaveLength(4);
    expect(response.body.items).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: 'anonymous nickname only',
        }),
      ]),
    );
  });
});

async function createBoard(
  prisma: PrismaService,
  slug: string,
  readRule: AccessRule,
  isActive = true,
  identityMode: IdentityMode = IdentityMode.NICKNAME,
) {
  return prisma.board.create({
    data: rootBoardInput({
      slug,
      name: `${slug} board`,
      isActive,
      policy: {
        create: {
          identityMode,
          readRule,
          writeRule: WriteAccessRule.VERIFIED_MEMBER,
        },
      },
    }),
  });
}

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

async function createUser(prisma: PrismaService, nicknamePrefix: string) {
  const suffix = `${nicknamePrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  return prisma.user.create({
    data: {
      email: `${suffix}@example.com`,
      nickname: suffix,
      passwordHash: 'salt:hash',
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });
}
