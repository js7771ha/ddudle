import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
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
      data: rootBoardInput({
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
      }),
    });

    await prisma.board.create({
      data: rootBoardInput({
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
      }),
    });

    await prisma.board.create({
      data: rootBoardInput({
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
      }),
    });

    await prisma.board.create({
      data: rootBoardInput({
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
      }),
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

  it('returns the full public board tree for the all-boards page', async () => {
    const root = await prisma.board.create({
      data: rootBoardInput({
        slug: 'community',
        name: '커뮤니티',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const game = await prisma.board.create({
      data: {
        slug: 'game',
        depth: 2,
        parentId: root.id,
        pathSlug: 'community/game',
        name: '게임',
        sortOrder: 1,
        isActive: true,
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
        slug: 'league-of-legends',
        depth: 3,
        parentId: game.id,
        pathSlug: 'community/game/league-of-legends',
        name: '리그 오브 레전드',
        sortOrder: 1,
        isActive: true,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    const response = await request(app.getHttpServer()).get('/boards/all');

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: expect.any(Number),
          slug: 'community',
          name: '커뮤니티',
          depth: 1,
          pathSlug: 'community',
          children: [
            expect.objectContaining({
              id: expect.any(Number),
              slug: 'game',
              name: '게임',
              depth: 2,
              pathSlug: 'community/game',
              children: [
                expect.objectContaining({
                  id: expect.any(Number),
                  slug: 'league-of-legends',
                  name: '리그 오브 레전드',
                  depth: 3,
                  pathSlug: 'community/game/league-of-legends',
                  children: [],
                }),
              ],
            }),
          ],
        }),
      ]),
    );
  });

  it('returns capped public board page data with newest posts first and ad policy', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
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
      }),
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
        id: Number(board.id),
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
      pagination: {
        page: 1,
        pageSize: 30,
        totalCount: 25,
        totalPages: 1,
      },
      adPolicy: {
        boardSlug: 'free-detail',
        boardTopAd: true,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      },
    });
    expect(response.body.posts).toHaveLength(25);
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
        title: 'Post 0',
      }),
    );
  });

  it('returns paginated public board page data with 30 posts per page', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
        slug: 'paged-board',
        name: 'Paged Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const author = await prisma.user.create({
      data: {
        email: 'paged-board-author@example.com',
        nickname: 'paged-board-author',
        passwordHash: 'salt:hash',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    for (let index = 0; index < 35; index += 1) {
      await prisma.post.create({
        data: {
          boardId: board.id,
          authorId: author.id,
          title: `Page Post ${index}`,
          contentMarkdown: `Content ${index}`,
          createdAt: new Date(Date.UTC(2026, 3, 16, 0, index, 0)),
        },
      });
    }

    const response = await request(app.getHttpServer()).get('/boards/paged-board?page=2');

    expect(response.status).toBe(200);
    expect(response.body.pagination).toEqual({
      page: 2,
      pageSize: 30,
      totalCount: 35,
      totalPages: 2,
    });
    expect(response.body.posts).toHaveLength(5);
    expect(response.body.posts[0]).toEqual(
      expect.objectContaining({
        title: 'Page Post 4',
      }),
    );
    expect(response.body.posts.at(-1)).toEqual(
      expect.objectContaining({
        title: 'Page Post 0',
      }),
    );
  });

  it('masks author names on public anonymous boards', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
        slug: 'anon-board',
        name: 'Anonymous Board',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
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

  it('resolves nested public boards by encoded pathSlug and returns children instead of posts for branch nodes', async () => {
    const community = await prisma.board.create({
      data: rootBoardInput({
        slug: 'community-branch',
        name: '커뮤니티',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });
    const hobby = await prisma.board.create({
      data: {
        slug: 'hobby',
        depth: 2,
        parentId: community.id,
        pathSlug: 'community-branch/hobby',
        name: '취미',
        sortOrder: 2,
        policy: {
          create: {
            identityMode: 'REAL_NAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: true,
            postTopAd: false,
            postBottomAd: true,
          },
        },
      },
    });
    const photo = await prisma.board.create({
      data: {
        slug: 'photo',
        depth: 3,
        parentId: hobby.id,
        pathSlug: 'community-branch/hobby/photo',
        name: '사진',
        sortOrder: 3,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });
    const author = await prisma.user.create({
      data: {
        email: 'nested-board-author@example.com',
        nickname: 'nested-author',
        passwordHash: 'salt:hash',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    await prisma.post.create({
      data: {
        boardId: hobby.id,
        authorId: author.id,
        title: 'Should be hidden by children',
        contentMarkdown: 'branch node post',
      },
    });

    const response = await request(app.getHttpServer()).get(
      '/boards/community-branch%2Fhobby',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      board: {
        id: Number(hobby.id),
        slug: 'hobby',
        name: '취미',
        depth: 2,
        pathSlug: 'community-branch/hobby',
        identityMode: 'REAL_NAME',
        writeRule: 'VERIFIED_MEMBER',
        hasChildren: true,
      },
      children: [
        {
          id: Number(photo.id),
          slug: 'photo',
          name: '사진',
          depth: 3,
          pathSlug: 'community-branch/hobby/photo',
          hasChildren: false,
        },
      ],
      posts: [],
      pagination: {
        page: 1,
        pageSize: 30,
        totalCount: 0,
        totalPages: 0,
      },
      adPolicy: {
        boardSlug: 'hobby',
        boardTopAd: false,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: true,
      },
    });
  });

  it('resolves encoded 3depth public board pathSlugs over HTTP', async () => {
    const community = await prisma.board.create({
      data: rootBoardInput({
        slug: 'community-leaf',
        name: '커뮤니티 리프',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });
    const game = await prisma.board.create({
      data: {
        slug: 'game',
        depth: 2,
        parentId: community.id,
        pathSlug: 'community-leaf/game',
        name: '게임',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });
    const leaf = await prisma.board.create({
      data: {
        slug: 'league-of-legends',
        depth: 3,
        parentId: game.id,
        pathSlug: 'community-leaf/game/league-of-legends',
        name: '리그 오브 레전드',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
    });

    const response = await request(app.getHttpServer()).get(
      '/boards/community-leaf%2Fgame%2Fleague-of-legends',
    );

    expect(response.status).toBe(200);
    expect(response.body.board).toEqual({
      id: Number(leaf.id),
      slug: 'league-of-legends',
      name: '리그 오브 레전드',
      depth: 3,
      pathSlug: 'community-leaf/game/league-of-legends',
      identityMode: 'NICKNAME',
      writeRule: 'VERIFIED_MEMBER',
      hasChildren: false,
    });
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
