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
      data: {
        slug: 'free',
        name: 'Free Board',
        policy: {
          create: {
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            showTopAd: true,
            showListMiddleAd: false,
            showBottomAd: true,
          },
        },
      },
    });

    const response = await request(app.getHttpServer()).get('/boards/free/ad-policy');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      boardSlug: 'free',
      showTopAd: true,
      showListMiddleAd: false,
      showBottomAd: true,
    });
  });
});
