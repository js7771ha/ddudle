import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { IdentityMode, UserStatus } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('admin authorization', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('admin-authz-e2e');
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

  it('rejects board policy updates without board.manage permission', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'free',
        name: 'Free Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'member.manage');

    const response = await request(app.getHttpServer())
      .patch('/admin/boards/free/policy')
      .set('Cookie', cookie)
      .send({ identityMode: IdentityMode.PUBLIC_ANONYMOUS });

    expect(response.status).toBe(403);
  });

  it('rejects member status updates without member.manage permission', async () => {
    const operator = await createUser(prisma, 'member-operator');
    const target = await createUser(prisma, 'member-target');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .patch(`/admin/members/${target.id}/status`)
      .set('Cookie', cookie)
      .send({ status: UserStatus.SUSPENDED });

    expect(response.status).toBe(403);
  });

  it('allows board operators to list boards and update policy', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'notices',
        name: 'Notices',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'REAL_NAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-manager');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const listResponse = await request(app.getHttpServer())
      .get('/admin/boards')
      .set('Cookie', cookie);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: expect.any(Number),
          slug: 'notices',
          name: 'Notices',
          depth: 1,
          parentId: null,
          pathSlug: 'notices',
          isActive: true,
          sortOrder: 1,
          identityMode: 'REAL_NAME',
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: false,
          postBottomAd: false,
        }),
      ]),
    });

    const updateResponse = await request(app.getHttpServer())
      .patch('/admin/boards/notices/policy')
      .set('Cookie', cookie)
      .send({
        identityMode: IdentityMode.PUBLIC_ANONYMOUS,
        boardListMiddleAd: true,
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.board).toEqual(
      expect.objectContaining({
        slug: 'notices',
        identityMode: 'PUBLIC_ANONYMOUS',
        boardTopAd: true,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      }),
    );
  });

  it('allows board operators to fetch single board detail', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'board-detail',
        name: 'Board Detail',
        sortOrder: 4,
        isActive: true,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: true,
            postTopAd: false,
            postBottomAd: false,
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-detail-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .get('/admin/boards/board-detail')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-detail',
        name: 'Board Detail',
        depth: 1,
        parentId: null,
        pathSlug: 'board-detail',
        isActive: true,
        sortOrder: 4,
        identityMode: 'NICKNAME',
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: false,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      }),
    );
  });

  it('allows board operators to create a board', async () => {
    const operator = await createUser(prisma, 'board-create-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .post('/admin/boards')
      .set('Cookie', cookie)
      .send({
        slug: 'board-create',
        name: 'Board Create',
        depth: 1,
        parentId: null,
        isActive: true,
        sortOrder: 8,
        identityMode: IdentityMode.PUBLIC_ANONYMOUS,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: true,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: true,
      });

    expect(response.status).toBe(201);
    expect(response.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-create',
        name: 'Board Create',
        depth: 1,
        parentId: null,
        pathSlug: 'board-create',
        isActive: true,
        sortOrder: 8,
        identityMode: 'PUBLIC_ANONYMOUS',
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: true,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: true,
      }),
    );

    const storedBoard = await prisma.board.findUnique({
      where: { pathSlug: 'board-create' },
      include: { policy: true },
    });

    expect(storedBoard).toEqual(
      expect.objectContaining({
        slug: 'board-create',
        name: 'Board Create',
        depth: 1,
        parentId: null,
        pathSlug: 'board-create',
        isActive: true,
        sortOrder: 8,
        policy: expect.objectContaining({
          identityMode: 'PUBLIC_ANONYMOUS',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: false,
          postBottomAd: true,
        }),
      }),
    );
  });

  it('allows board operators to create nested boards with derived pathSlug', async () => {
    const parent = await prisma.board.create({
      data: rootBoardInput({
        slug: 'community-admin',
        name: 'Community Admin',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });
    const operator = await createUser(prisma, 'board-create-nested-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .post('/admin/boards')
      .set('Cookie', cookie)
      .send({
        slug: 'free-admin',
        name: 'Free Admin',
        depth: 2,
        parentId: Number(parent.id),
        isActive: true,
        sortOrder: 9,
        identityMode: IdentityMode.NICKNAME,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: false,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      });

    expect(response.status).toBe(201);
    expect(response.body.board).toEqual(
      expect.objectContaining({
        slug: 'free-admin',
        name: 'Free Admin',
        depth: 2,
        parentId: Number(parent.id),
        pathSlug: 'community-admin/free-admin',
        isActive: true,
        sortOrder: 9,
        identityMode: 'NICKNAME',
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
      }),
    );
  });

  it('rejects invalid board tree relationships on create', async () => {
    const root = await prisma.board.create({
      data: rootBoardInput({
        slug: 'tree-root',
        name: 'Tree Root',
      }),
    });
    const child = await prisma.board.create({
      data: {
        slug: 'tree-child',
        depth: 2,
        parentId: root.id,
        pathSlug: 'tree-root/tree-child',
        name: 'Tree Child',
      },
    });
    const operator = await createUser(prisma, 'board-tree-invalid-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const invalidCases = [
      {
        body: {
          slug: 'invalid-depth1-parent',
          name: 'Invalid Depth1 Parent',
          depth: 1,
          parentId: Number(root.id),
        },
      },
      {
        body: {
          slug: 'invalid-depth2-rootless',
          name: 'Invalid Depth2 Rootless',
          depth: 2,
          parentId: null,
        },
      },
      {
        body: {
          slug: 'invalid-depth3-parent',
          name: 'Invalid Depth3 Parent',
          depth: 3,
          parentId: Number(root.id),
        },
      },
      {
        body: {
          slug: 'invalid-depth4',
          name: 'Invalid Depth4',
          depth: 4,
          parentId: Number(child.id),
        },
      },
    ];

    for (const invalidCase of invalidCases) {
      const response = await request(app.getHttpServer())
        .post('/admin/boards')
        .set('Cookie', cookie)
        .send({
          ...invalidCase.body,
          isActive: true,
          sortOrder: 0,
          identityMode: IdentityMode.NICKNAME,
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          boardTopAd: false,
          boardListMiddleAd: false,
          postTopAd: false,
          postBottomAd: false,
        });

      expect(response.status).toBe(400);
    }
  });

  it('allows board operators to update mutable board core fields and policy fields', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'board-update-source',
        name: 'Board Update Source',
        sortOrder: 2,
        isActive: true,
      }),
    });

    const operator = await createUser(prisma, 'board-update-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .patch('/admin/boards/board-update-source')
      .set('Cookie', cookie)
      .send({
        name: 'Board Update Target',
        sortOrder: 5,
        isActive: false,
        identityMode: IdentityMode.REAL_NAME,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: true,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      });

    expect(response.status).toBe(200);
    expect(response.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-update-source',
        name: 'Board Update Target',
        depth: 1,
        parentId: null,
        pathSlug: 'board-update-source',
        isActive: false,
        sortOrder: 5,
        identityMode: 'REAL_NAME',
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: true,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: false,
      }),
    );

    const storedBoard = await prisma.board.findUnique({
      where: { pathSlug: 'board-update-source' },
      include: { policy: true },
    });

    expect(storedBoard).toEqual(
      expect.objectContaining({
        slug: 'board-update-source',
        name: 'Board Update Target',
        isActive: false,
        sortOrder: 5,
        policy: expect.objectContaining({
          identityMode: 'REAL_NAME',
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          boardTopAd: true,
          boardListMiddleAd: true,
          postTopAd: false,
          postBottomAd: false,
        }),
      }),
    );
  });

  it('allows board operators to hide and restore a board', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'board-visibility',
        name: 'Board Visibility',
        isActive: true,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-visibility-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const hideResponse = await request(app.getHttpServer())
      .patch('/admin/boards/board-visibility/visibility')
      .set('Cookie', cookie)
      .send({ isActive: false });

    expect(hideResponse.status).toBe(200);
    expect(hideResponse.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-visibility',
        isActive: false,
      }),
    );

    const restoreResponse = await request(app.getHttpServer())
      .patch('/admin/boards/board-visibility/visibility')
      .set('Cookie', cookie)
      .send({ isActive: true });

    expect(restoreResponse.status).toBe(200);
    expect(restoreResponse.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-visibility',
        isActive: true,
      }),
    );
  });

  it('preserves existing policy when only core board fields are updated', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'board-core-only',
        name: 'Board Core Only',
        sortOrder: 3,
        isActive: true,
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: true,
            postTopAd: false,
            postBottomAd: true,
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-core-only-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .patch('/admin/boards/board-core-only')
      .set('Cookie', cookie)
      .send({
        name: 'Board Core Only Renamed',
        sortOrder: 9,
      });

    expect(response.status).toBe(200);
    expect(response.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-core-only',
        name: 'Board Core Only Renamed',
        sortOrder: 9,
        identityMode: 'PUBLIC_ANONYMOUS',
        boardTopAd: false,
        boardListMiddleAd: true,
        postTopAd: false,
        postBottomAd: true,
      }),
    );
  });

  it('merges a single policy field update without resetting the remaining fields', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'board-policy-merge',
        name: 'Board Policy Merge',
        sortOrder: 10,
        isActive: true,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-policy-merge-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .patch('/admin/boards/board-policy-merge')
      .set('Cookie', cookie)
      .send({
        postBottomAd: true,
      });

    expect(response.status).toBe(200);
    expect(response.body.board).toEqual(
      expect.objectContaining({
        slug: 'board-policy-merge',
        identityMode: 'NICKNAME',
        boardTopAd: true,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: true,
      }),
    );
  });

  it('rejects board creation without board.manage permission', async () => {
    const operator = await createUser(prisma, 'board-create-denied');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'member.manage');

    const response = await request(app.getHttpServer())
      .post('/admin/boards')
      .set('Cookie', cookie)
      .send({
        slug: 'board-denied',
        name: 'Board Denied',
        depth: 1,
        parentId: null,
        isActive: true,
        sortOrder: 0,
        identityMode: IdentityMode.NICKNAME,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: false,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: false,
      });

    expect(response.status).toBe(403);
  });

  it('rejects invalid board slugs on create and immutable tree fields on update', async () => {
    const operator = await createUser(prisma, 'board-invalid-slug-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    await prisma.board.create({
      data: rootBoardInput({
        slug: 'valid-board',
        name: 'Valid Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const createResponse = await request(app.getHttpServer())
      .post('/admin/boards')
      .set('Cookie', cookie)
      .send({
        slug: 'invalid/board',
        name: 'Invalid Board',
        depth: 1,
        parentId: null,
        isActive: true,
        sortOrder: 1,
        identityMode: IdentityMode.NICKNAME,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: false,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: false,
      });

    expect(createResponse.status).toBe(400);

    const updateResponse = await request(app.getHttpServer())
      .patch('/admin/boards/valid-board')
      .set('Cookie', cookie)
      .send({
        slug: 'still-invalid',
        depth: 2,
        parentId: 999999,
      });

    expect(updateResponse.status).toBe(400);
    expect(updateResponse.body.message).toEqual(
      expect.arrayContaining([
        'property slug should not exist',
        'property depth should not exist',
        'property parentId should not exist',
      ]),
    );
  });

  it('rejects duplicate board slugs with a conflict response', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'board-duplicate',
        name: 'Board Duplicate Existing',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });

    const operator = await createUser(prisma, 'board-duplicate-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .post('/admin/boards')
      .set('Cookie', cookie)
      .send({
        slug: 'board-duplicate',
        name: 'Board Duplicate New',
        depth: 1,
        parentId: null,
        isActive: true,
        sortOrder: 3,
        identityMode: IdentityMode.NICKNAME,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: false,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: false,
      });

    expect(response.status).toBe(409);
  });

  it('rejects duplicate board slugs under the same parent', async () => {
    const parent = await prisma.board.create({
      data: rootBoardInput({
        slug: 'duplicate-parent',
        name: 'Duplicate Parent',
      }),
    });
    await prisma.board.create({
      data: {
        slug: 'duplicate-child',
        depth: 2,
        parentId: parent.id,
        pathSlug: 'duplicate-parent/duplicate-child',
        name: 'Duplicate Child',
      },
    });

    const operator = await createUser(prisma, 'board-duplicate-child-operator');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .post('/admin/boards')
      .set('Cookie', cookie)
      .send({
        slug: 'duplicate-child',
        name: 'Duplicate Child Again',
        depth: 2,
        parentId: Number(parent.id),
        isActive: true,
        sortOrder: 1,
        identityMode: IdentityMode.NICKNAME,
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        boardTopAd: false,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: false,
      });

    expect(response.status).toBe(409);
  });

  it('allows member operators to list members and update member status', async () => {
    const operator = await createUser(prisma, 'member-manager');
    const target = await createUser(prisma, 'member-review');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'member.manage');

    const listResponse = await request(app.getHttpServer())
      .get('/admin/members')
      .set('Cookie', cookie);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: expect.any(Number),
          nickname: target.nickname,
          status: 'ACTIVE',
        }),
      ]),
    });

    const updateResponse = await request(app.getHttpServer())
      .patch(`/admin/members/${target.id}/status`)
      .set('Cookie', cookie)
      .send({ status: UserStatus.SUSPENDED });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.member).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        status: 'SUSPENDED',
        permissions: [],
      }),
    );

    const storedUser = await prisma.user.findUnique({
      where: { id: target.id },
      select: {
        status: true,
        emailVerifiedAt: true,
      },
    });

    expect(storedUser).toEqual({
      status: 'SUSPENDED',
      emailVerifiedAt: expect.any(Date),
    });
  });

  it('preserves the target member permissions in the status update response', async () => {
    const operator = await createUser(prisma, 'member-preserver');
    const target = await createUser(prisma, 'member-with-role');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'member.manage');
    await assignPermission(prisma, target.id, 'board.manage');

    const response = await request(app.getHttpServer())
      .patch(`/admin/members/${target.id}/status`)
      .set('Cookie', cookie)
      .send({ status: UserStatus.SUSPENDED });

    expect(response.status).toBe(200);
    expect(response.body.member).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        status: 'SUSPENDED',
        permissions: ['board.manage'],
      }),
    );
  });

  it('allows moderation operators to list open reports', async () => {
    const board = await prisma.board.create({
      data: rootBoardInput({
        slug: `report-admin-${Date.now()}`,
        name: 'Report Admin Board',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });
    const author = await createUser(prisma, 'report-author');
    const reporter = await createUser(prisma, 'reporter-user');
    const operator = await createUser(prisma, 'moderation-manager');
    const cookie = await loginAs(app, operator.email, operator.password);

    await assignPermission(prisma, operator.id, 'moderation.manage');

    const post = await prisma.post.create({
      data: {
        boardId: board.id,
        authorId: author.id,
        title: 'Reported from admin list',
        contentMarkdown: 'needs moderation',
      },
    });
    const comment = await prisma.comment.create({
      data: {
        postId: post.id,
        authorId: author.id,
        contentMarkdown: 'reported comment',
      },
    });

    await prisma.report.createMany({
      data: [
        {
          reporterId: reporter.id,
          targetType: 'POST',
          targetId: post.id,
          reason: 'spam',
        },
        {
          reporterId: reporter.id,
          targetType: 'COMMENT',
          targetId: comment.id,
          reason: 'abuse',
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get('/admin/reports')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: expect.arrayContaining([
        expect.objectContaining({
          targetType: 'POST',
          targetId: expect.any(Number),
          reason: 'spam',
          status: 'OPEN',
        }),
        expect.objectContaining({
          targetType: 'COMMENT',
          targetId: expect.any(Number),
          reason: 'abuse',
          status: 'OPEN',
        }),
      ]),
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

async function createUser(prisma: PrismaService, nicknamePrefix: string) {
  const suffix = `${nicknamePrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const password = 'Password123!';
  const email = `${suffix}@example.com`;

  const user = await prisma.user.create({
    data: {
      email,
      nickname: suffix,
      passwordHash: 'salt:hash',
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  // Use the real auth flow to issue the admin session cookie the controllers will rely on.
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(password),
    },
  });

  return { ...user, email, password };
}

async function assignPermission(prisma: PrismaService, userId: bigint, code: string) {
  const permission = await prisma.permission.upsert({
    where: { code },
    update: {},
    create: { code },
  });

  const role = await prisma.role.create({
    data: {
      name: `role-${code}-${userId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      permissions: {
        create: {
          permissionId: permission.id,
        },
      },
    },
  });

  await prisma.userRole.create({
    data: {
      userId,
      roleId: role.id,
    },
  });
}

async function loginAs(app: INestApplication, email: string, password: string) {
  const response = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password });

  expect(response.status).toBe(201);
  expect(response.body.id).toEqual(expect.any(Number));

  const cookie = response.headers['set-cookie']?.[0];

  expect(cookie).toEqual(expect.stringContaining('ddudle_session='));

  return cookie;
}

async function hashPassword(password: string) {
  const { scrypt: scryptCallback, randomBytes } = await import('node:crypto');
  const { promisify } = await import('node:util');

  const scrypt = promisify(scryptCallback);
  const salt = randomBytes(16).toString('hex');
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;

  return `${salt}:${derivedKey.toString('hex')}`;
}
