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

describe('board ad policy', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('ads-e2e');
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

  it('returns the board ad flags for public rendering', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'free',
        name: 'Free Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: true,
          },
        },
      }),
    });

    const response = await request(app.getHttpServer()).get('/boards/free/ad-policy');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      boardSlug: 'free',
      boardTopAd: true,
      boardListMiddleAd: false,
      postTopAd: false,
      postBottomAd: true,
    });
  });

  it('does not leak ad policy for non-public boards', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'members-only',
        name: 'Members Only',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'VERIFIED_MEMBER',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: true,
            postTopAd: true,
            postBottomAd: true,
          },
        },
      }),
    });

    const response = await request(app.getHttpServer()).get('/boards/members-only/ad-policy');

    expect(response.status).toBe(404);
  });

  it('does not leak ad policy for inactive boards', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'archived',
        name: 'Archived',
        isActive: false,
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: true,
            postTopAd: true,
            postBottomAd: true,
          },
        },
      }),
    });

    const response = await request(app.getHttpServer()).get('/boards/archived/ad-policy');

    expect(response.status).toBe(404);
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
