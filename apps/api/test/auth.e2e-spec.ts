import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('auth registration', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DATABASE_URL = createTestDatabaseUrl('auth-e2e');
    prepareDatabase(process.env.DATABASE_URL);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    cleanupDatabases();
  });

  it('creates a pending_verification user', async () => {
    const suffix = Date.now();
    const email = `user-${suffix}@example.com`;
    const response = await request(app.getHttpServer()).post('/auth/register').send({
      email,
      password: 'Password123!',
      nickname: `user${suffix}`,
    });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('pending_verification');
  });
});
