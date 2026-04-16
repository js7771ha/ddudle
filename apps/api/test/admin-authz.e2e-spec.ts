import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { IdentityMode, UserStatus } from '@prisma/client';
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
      data: {
        slug: 'free',
        name: 'Free Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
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
      data: {
        slug: 'notices',
        name: 'Notices',
        sortOrder: 1,
        policy: {
          create: {
            identityMode: 'REAL_NAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            showTopAd: true,
            showListMiddleAd: false,
            showBottomAd: false,
          },
        },
      },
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
          slug: 'notices',
          name: 'Notices',
          identityMode: 'REAL_NAME',
          showTopAd: true,
        }),
      ]),
    });

    const updateResponse = await request(app.getHttpServer())
      .patch('/admin/boards/notices/policy')
      .set('Cookie', cookie)
      .send({
        identityMode: IdentityMode.PUBLIC_ANONYMOUS,
        showListMiddleAd: true,
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.board).toEqual(
      expect.objectContaining({
        slug: 'notices',
        identityMode: 'PUBLIC_ANONYMOUS',
        showTopAd: true,
        showListMiddleAd: true,
        showBottomAd: false,
      }),
    );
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
          id: target.id,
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
        id: target.id,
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
        id: target.id,
        status: 'SUSPENDED',
        permissions: ['board.manage'],
      }),
    );
  });

  it('allows moderation operators to list open reports', async () => {
    const board = await prisma.board.create({
      data: {
        slug: `report-admin-${Date.now()}`,
        name: 'Report Admin Board',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      },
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
          targetId: post.id,
          reason: 'spam',
          status: 'OPEN',
        }),
        expect.objectContaining({
          targetType: 'COMMENT',
          targetId: comment.id,
          reason: 'abuse',
          status: 'OPEN',
        }),
      ]),
    });
  });
});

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

async function assignPermission(prisma: PrismaService, userId: string, code: string) {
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
