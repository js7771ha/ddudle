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
          slug: 'notice',
          name: 'Notice Board',
          sortOrder: 1,
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          identityMode: 'REAL_NAME',
        },
        {
          slug: 'free',
          name: 'Free Board',
          sortOrder: 2,
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          identityMode: 'NICKNAME',
        },
      ],
    });
  });
});
