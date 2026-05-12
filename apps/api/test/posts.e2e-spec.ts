import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import request from 'supertest';
import { UserStatus } from '@prisma/client';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { asExternalId, asHeaderId } from './id-helpers';
import {
  cleanupDatabases,
  createTestDatabaseUrl,
  prepareDatabase,
} from './test-database';

describe('posts and comments', () => {
  jest.setTimeout(30_000);
  const interimActorHeaderEnv = 'ALLOW_INTERIM_USER_ID_HEADER';

  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const { databaseUrl } = createTestDatabaseUrl('posts-e2e');
    process.env.DATABASE_URL = databaseUrl;
    prepareDatabase(process.env.DATABASE_URL);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterEach(() => {
    delete process.env[interimActorHeaderEnv];
  });

  afterAll(async () => {
    await app?.close();
    cleanupDatabases();
  });

  it('rejects post creation for unauthenticated users', async () => {
    await createBoard(prisma, 'free-anon');

    const response = await request(app.getHttpServer())
      .post('/boards/free-anon/posts')
      .send({
        title: 'hello',
        contentHtml: '<p>hello</p>',
      });

    expect(response.status).toBe(401);
  });

  it('rejects spoofed actor headers unless interim header mode is enabled', async () => {
    await createBoard(prisma, 'spoofed-header');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'spoofed');

    const response = await request(app.getHttpServer())
      .post('/boards/spoofed-header/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'hello',
        contentHtml: '<p>hello</p>',
      });

    expect(response.status).toBe(401);
  });

  it('rejects post creation for pending users on verified-member boards', async () => {
    await createBoard(prisma, 'verified-only');
    const user = await createUser(prisma, UserStatus.PENDING_VERIFICATION, 'pending');
    process.env[interimActorHeaderEnv] = 'true';

    const response = await request(app.getHttpServer())
      .post('/boards/verified-only/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'hello',
        contentHtml: '<p>hello</p>',
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toContain('verified');
  });

  it('rejects whitespace-only post payloads', async () => {
    await createBoard(prisma, 'validated-post');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'validated-post');
    process.env[interimActorHeaderEnv] = 'true';

    const response = await request(app.getHttpServer())
      .post('/boards/validated-post/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: '   ',
        contentHtml: '   ',
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('title'),
        expect.stringContaining('should not be empty'),
        expect.stringContaining('contentHtml'),
      ]),
    );
  });

  it('rejects empty rich text shells for posts', async () => {
    await createBoard(prisma, 'validated-rich-text-post');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'validated-rich-text-post');
    process.env[interimActorHeaderEnv] = 'true';

    const response = await request(app.getHttpServer())
      .post('/boards/validated-rich-text-post/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'shell only',
        contentHtml: '<p></p>',
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('contentHtml must not be empty');
  });

  it('allows verified members to create posts and comments when board policy permits writing', async () => {
    await createBoard(prisma, 'free-verified');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'writer');
    process.env[interimActorHeaderEnv] = 'true';

    const postResponse = await request(app.getHttpServer())
      .post('/boards/free-verified/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'First post',
        contentHtml: '<h1>hello</h1>',
      });

    expect(postResponse.status).toBe(201);
    expect(postResponse.body).toEqual(
      expect.objectContaining({
        title: 'First post',
        contentHtml: '<h1>hello</h1>',
        authorId: asExternalId(user.id),
      }),
    );

    const commentResponse = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('x-user-id', asHeaderId(user.id))
      .send({
        contentMarkdown: 'nice post',
      });

    expect(commentResponse.status).toBe(201);
    expect(commentResponse.body).toEqual(
      expect.objectContaining({
        postId: postResponse.body.id,
        authorId: asExternalId(user.id),
        contentMarkdown: 'nice post',
      }),
    );
  });

  it('allows verified members to write through the cookie-backed session flow', async () => {
    await createBoard(prisma, 'cookie-writer');
    const suffix = Date.now();
    const credentials = {
      email: `cookie-writer-${suffix}@example.com`,
      password: 'Password123!',
      nickname: `cw${suffix}`,
    };

    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(credentials)
      .expect(201);

    const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    const verifyResponse = await request(app.getHttpServer())
      .post('/auth/verify-email')
      .set('Cookie', loginResponse.headers['set-cookie'])
      .send({
        token: registerResponse.body.verificationToken,
      });

    const postResponse = await request(app.getHttpServer())
      .post('/boards/cookie-writer/posts')
      .set('Cookie', verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie'])
      .send({
        title: 'Cookie session post',
        contentHtml: '<h1>signed session</h1>',
      });

    expect(postResponse.status).toBe(201);
    expect(postResponse.body).toEqual(
      expect.objectContaining({
        title: 'Cookie session post',
        contentHtml: '<h1>signed session</h1>',
      }),
    );

    const commentResponse = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('Cookie', verifyResponse.headers['set-cookie'] ?? loginResponse.headers['set-cookie'])
      .send({
        contentMarkdown: 'cookie comment',
      });

    expect(commentResponse.status).toBe(201);
    expect(commentResponse.body).toEqual(
      expect.objectContaining({
        postId: postResponse.body.id,
        contentMarkdown: 'cookie comment',
      }),
    );
  });

  it('persists image object keys and masks public anonymous authors on post detail responses', async () => {
    await prisma.board.create({
      data: rootBoardInput({
        slug: 'anonymous-images',
        name: 'anonymous-images board',
        policy: {
          create: {
            identityMode: 'PUBLIC_ANONYMOUS',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
          },
        },
      }),
    });
    const user = await createUser(prisma, UserStatus.ACTIVE, 'anonymous-images');
    process.env[interimActorHeaderEnv] = 'true';
    const postImageObjectKey = await uploadOwnedImage(
      app,
      user.id,
      'post-image.png',
      Buffer.from('post-image'),
    );
    const commentImageObjectKey = await uploadOwnedImage(
      app,
      user.id,
      'comment-image.png',
      Buffer.from('comment-image'),
    );

    const postResponse = await request(app.getHttpServer())
      .post('/boards/anonymous-images/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'Image post',
        contentHtml: `<p>images</p><p><img src="/uploads/${postImageObjectKey}" alt="post image" /></p>`,
        imageObjectKeys: [postImageObjectKey],
      });

    expect(postResponse.status).toBe(201);

    const commentResponse = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('x-user-id', asHeaderId(user.id))
      .send({
        contentMarkdown: 'comment image',
        imageObjectKeys: [commentImageObjectKey],
      });

    expect(commentResponse.status).toBe(201);

    const publicResponse = await request(app.getHttpServer()).get(`/posts/${postResponse.body.id}`);

    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.post).toEqual(
      expect.objectContaining({
        title: 'Image post',
        authorName: '익명',
        imageObjectKeys: [postImageObjectKey],
      }),
    );
    expect(publicResponse.body.post.contentHtml).toContain(`/uploads/${postImageObjectKey}`);
    expect(publicResponse.body.comments[0]).toEqual(
      expect.objectContaining({
        authorName: '익명',
        imageObjectKeys: [commentImageObjectKey],
      }),
    );
  });

  it('rejects post creation when any attachment key is owned by another user', async () => {
    await createBoard(prisma, 'post-attachment-ownership');
    const uploader = await createUser(prisma, UserStatus.ACTIVE, 'post-attachment-owner');
    const writer = await createUser(prisma, UserStatus.ACTIVE, 'post-attachment-writer');
    process.env[interimActorHeaderEnv] = 'true';

    const ownedKey = await uploadOwnedImage(
      app,
      writer.id,
      'writer-image.png',
      Buffer.from('writer-image'),
    );
    const foreignKey = await uploadOwnedImage(
      app,
      uploader.id,
      'foreign-image.png',
      Buffer.from('foreign-image'),
    );

    const response = await request(app.getHttpServer())
      .post('/boards/post-attachment-ownership/posts')
      .set('x-user-id', asHeaderId(writer.id))
      .send({
        title: 'Blocked post',
        contentHtml: '<p>blocked</p>',
        imageObjectKeys: [ownedKey, foreignKey],
      });

    expect(response.status).toBe(404);
    expect(response.body.message).toContain('uploaded object not found');
  });

  it('rejects comment creation when any attachment key is owned by another user', async () => {
    await createBoard(prisma, 'comment-attachment-ownership');
    const uploader = await createUser(prisma, UserStatus.ACTIVE, 'comment-attachment-owner');
    const commenter = await createUser(prisma, UserStatus.ACTIVE, 'comment-attachment-writer');
    process.env[interimActorHeaderEnv] = 'true';

    const postResponse = await request(app.getHttpServer())
      .post('/boards/comment-attachment-ownership/posts')
      .set('x-user-id', asHeaderId(commenter.id))
      .send({
        title: 'Comment target',
        contentHtml: '<p>target</p>',
      })
      .expect(201);

    const ownedKey = await uploadOwnedImage(
      app,
      commenter.id,
      'commenter-image.png',
      Buffer.from('commenter-image'),
    );
    const foreignKey = await uploadOwnedImage(
      app,
      uploader.id,
      'commenter-foreign-image.png',
      Buffer.from('commenter-foreign-image'),
    );

    const response = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('x-user-id', asHeaderId(commenter.id))
      .send({
        contentMarkdown: 'blocked comment',
        imageObjectKeys: [ownedKey, foreignKey],
      });

    expect(response.status).toBe(404);
    expect(response.body.message).toContain('uploaded object not found');
  });

  it('returns a capped public post page with board metadata and earliest comments first', async () => {
    const board = await createBoard(prisma, 'public-post-detail');
    const author = await createUser(prisma, UserStatus.ACTIVE, 'public-post-author');
    const commenter = await createUser(prisma, UserStatus.ACTIVE, 'public-post-commenter');

    const post = await prisma.post.create({
      data: {
        boardId: board.id,
        authorId: author.id,
        title: 'Public post',
        contentMarkdown: '# hello world',
        createdAt: new Date(Date.UTC(2026, 3, 16, 9, 0, 0)),
      },
    });

    for (let index = 0; index < 60; index += 1) {
      await prisma.comment.create({
        data: {
          postId: post.id,
          authorId: commenter.id,
          contentMarkdown: `Comment ${index}`,
          createdAt: new Date(Date.UTC(2026, 3, 16, 10, index, 0)),
        },
      });
    }

    const response = await request(app.getHttpServer()).get(`/posts/${post.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      adPolicy: {
        boardSlug: 'public-post-detail',
        boardTopAd: false,
        boardListMiddleAd: false,
        postTopAd: false,
        postBottomAd: false,
      },
      post: {
        id: asExternalId(post.id),
        title: 'Public post',
        contentHtml: '# hello world',
        createdAt: '2026-04-16T09:00:00.000Z',
        authorName: author.nickname,
        imageObjectKeys: [],
        board: {
          slug: 'public-post-detail',
          name: 'public-post-detail board',
          pathSlug: 'public-post-detail',
        },
      },
      comments: expect.any(Array),
    });
    expect(response.body.comments).toHaveLength(50);
    expect(response.body.comments[0]).toEqual(
      expect.objectContaining({
        authorName: commenter.nickname,
        contentMarkdown: 'Comment 0',
        imageObjectKeys: [],
      }),
    );
    expect(response.body.comments.at(-1)).toEqual(
      expect.objectContaining({
        contentMarkdown: 'Comment 49',
      }),
    );
  });

  it('rejects whitespace-only comment payloads', async () => {
    await createBoard(prisma, 'validated-comment');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'validated-comment');
    process.env[interimActorHeaderEnv] = 'true';

    const postResponse = await request(app.getHttpServer())
      .post('/boards/validated-comment/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'First post',
        contentHtml: '<p>hello</p>',
      });

    expect(postResponse.status).toBe(201);

    const commentResponse = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('x-user-id', asHeaderId(user.id))
      .send({
        contentMarkdown: '   ',
      });

    expect(commentResponse.status).toBe(400);
    expect(commentResponse.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('contentMarkdown'),
        expect.stringContaining('should not be empty'),
      ]),
    );
  });

  it('keeps comment validation active even after public post routes are registered', async () => {
    await createBoard(prisma, 'validated-comment-route');
    const user = await createUser(prisma, UserStatus.ACTIVE, 'validated-comment-route');
    process.env[interimActorHeaderEnv] = 'true';

    const postResponse = await request(app.getHttpServer())
      .post('/boards/validated-comment-route/posts')
      .set('x-user-id', asHeaderId(user.id))
      .send({
        title: 'First post',
        contentHtml: '<p>hello</p>',
      });

    expect(postResponse.status).toBe(201);

    await request(app.getHttpServer()).get(`/posts/${postResponse.body.id}`).expect(200);

    const commentResponse = await request(app.getHttpServer())
      .post(`/posts/${postResponse.body.id}/comments`)
      .set('x-user-id', asHeaderId(user.id))
      .send({
        contentMarkdown: '   ',
      });

    expect(commentResponse.status).toBe(400);
    expect(commentResponse.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('contentMarkdown'),
        expect.stringContaining('should not be empty'),
      ]),
    );
  });
});

async function createBoard(prisma: PrismaService, slug: string) {
  return prisma.board.create({
    data: rootBoardInput({
      slug,
      name: `${slug} board`,
      policy: {
        create: {
          identityMode: 'NICKNAME',
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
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

async function uploadOwnedImage(
  app: INestApplication,
  userId: bigint,
  filename: string,
  body: Buffer,
) {
  const presignResponse = await request(app.getHttpServer())
    .post('/uploads/presign')
    .set('x-user-id', asHeaderId(userId))
    .send({
      filename,
      mimeType: 'image/png',
      size: body.length,
    })
    .expect(201);

  await request(app.getHttpServer())
    .put(`/uploads/${presignResponse.body.objectKey}`)
    .set('x-user-id', asHeaderId(userId))
    .set('content-type', 'image/png')
    .send(body)
    .expect(200);

  return presignResponse.body.objectKey as string;
}

async function createUser(prisma: PrismaService, status: UserStatus, nicknamePrefix: string) {
  const suffix = `${nicknamePrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return prisma.user.create({
    data: {
      email: `${suffix}@example.com`,
      nickname: suffix,
      passwordHash: 'salt:hash',
      status,
      emailVerifiedAt: status === UserStatus.ACTIVE ? new Date() : null,
    },
  });
}
