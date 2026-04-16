import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('api workspace', () => {
  jest.setTimeout(30_000);

  let app: INestApplication;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('smoke-e2e');
    process.env.DATABASE_URL = databaseUrl;
    prepareDatabase(process.env.DATABASE_URL);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    cleanupDatabases();
  });

  it('boots the Nest app and serves the health payload', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect({
        status: 'ok',
        service: '@ddudle/api',
      });
  });
});
