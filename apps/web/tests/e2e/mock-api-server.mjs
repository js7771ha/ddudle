import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import process from 'node:process';
import { URL } from 'node:url';

const port = Number(process.env.MOCK_API_PORT ?? 3101);
const sessionCookieName = 'ddudle_session';
const state = createInitialState();

const server = createServer(async (request, response) => {
  try {
    await routeRequest(request, response);
  } catch (error) {
    response.writeHead(500, jsonHeaders());
    response.end(
      JSON.stringify({
        message: error instanceof Error ? error.message : 'unexpected mock api error',
      }),
    );
  }
});

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`mock api listening on http://127.0.0.1:${port}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}

async function routeRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? '127.0.0.1'}`);
  const method = request.method ?? 'GET';

  if (method === 'OPTIONS') {
    response.writeHead(204, corsHeaders());
    response.end();
    return;
  }

  if (method === 'GET' && url.pathname === '/boards') {
    respondJson(response, {
      items: state.boardOrder
        .map((slug) => state.boards[slug])
        .filter(isPublicBoard)
        .map((board) => {
          return {
            slug: board.slug,
            name: board.name,
            sortOrder: board.sortOrder,
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            identityMode: 'NICKNAME',
          };
        }),
    });
    return;
  }

  if (method === 'GET' && url.pathname.startsWith('/boards/')) {
    const slug = url.pathname.split('/')[2];
    const board = slug ? state.boards[slug] : undefined;
    if (!board || !isPublicBoard(board)) {
      respondJson(response, { message: 'board not found' }, 404);
      return;
    }

    respondJson(response, {
      board: {
        slug: board.slug,
        name: board.name,
        identityMode: 'NICKNAME',
        writeRule: 'VERIFIED_MEMBER',
      },
      posts: board.postIds.map((postId) => toBoardPostSummary(state.posts[postId])),
      adPolicy: {
        boardSlug: board.slug,
        showTopAd: true,
        showListMiddleAd: false,
        showBottomAd: true,
      },
    });
    return;
  }

  if (method === 'GET' && url.pathname.startsWith('/posts/')) {
    const postId = url.pathname.split('/')[2];
    const post = postId ? state.posts[postId] : undefined;
    const board = post ? state.boards[post.boardSlug] : undefined;
    if (!post || !board || !isPublicBoard(board)) {
      respondJson(response, { message: 'post not found' }, 404);
      return;
    }

    respondJson(response, {
      post: toPublicPost(post),
      comments: post.commentIds.map((commentId) => toPublicComment(state.comments[commentId])),
    });
    return;
  }

  if (method === 'GET' && url.pathname === '/search') {
    const query = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const items = !query
      ? []
      : Object.values(state.posts)
          .filter((post) => {
            const board = state.boards[post.boardSlug];
            return Boolean(board) && isPublicBoard(board) && matchesSearch(post, query);
          })
          .map((post) => toSearchResult(post));

    respondJson(response, { items });
    return;
  }

  if (method === 'POST' && url.pathname === '/auth/register') {
    const payload = await readJson(request);
    const verificationToken = `verify-${randomUUID()}`;
    const userId = `user-${randomUUID()}`;
    state.users[userId] = {
      id: userId,
      email: payload.email,
      nickname: payload.nickname,
      password: payload.password,
      status: 'pending_verification',
      permissions: [],
      verificationToken,
    };

    respondJson(response, { verificationToken }, 201);
    return;
  }

  if (method === 'POST' && url.pathname === '/auth/login') {
    const payload = await readJson(request);
    const user = Object.values(state.users).find(
      (candidate) =>
        candidate.email === payload.email && candidate.password === payload.password,
    );

    if (!user) {
      respondJson(response, { message: 'invalid credentials' }, 401);
      return;
    }

    const sessionToken = `session-${randomUUID()}`;
    state.sessions[sessionToken] = user.id;
    respondJson(
      response,
      toSessionUser(user),
      200,
      [`${sessionCookieName}=${sessionToken}; Path=/; HttpOnly; SameSite=Lax`],
    );
    return;
  }

  if (method === 'GET' && url.pathname === '/auth/me') {
    const user = getSessionUser(request);
    if (!user) {
      respondJson(response, { message: 'authentication required' }, 401);
      return;
    }

    respondJson(response, toSessionUser(user));
    return;
  }

  if (method === 'GET' && url.pathname === '/admin/reports') {
    const user = getSessionUser(request);
    if (!user) {
      respondJson(response, { message: 'authentication required' }, 401);
      return;
    }

    if (!user.permissions.includes('moderation.manage')) {
      respondJson(response, { message: 'missing permission: moderation.manage' }, 403);
      return;
    }

    respondJson(response, {
      items: [
        {
          id: 'report-1',
          targetType: 'POST',
          targetId: 'post-1',
          reason: 'spam',
          status: 'OPEN',
          createdAt: '2026-04-16T12:00:00.000Z',
        },
      ],
    });
    return;
  }

  if (method === 'POST' && url.pathname === '/auth/verify-email') {
    const user = getSessionUser(request);
    if (!user) {
      respondJson(response, { message: 'authentication required' }, 401);
      return;
    }

    const payload = await readJson(request);
    if (payload.token !== user.verificationToken) {
      respondJson(response, { message: 'invalid verification token' }, 401);
      return;
    }

    user.status = 'active';
    respondJson(response, toSessionUser(user));
    return;
  }

  if (method === 'POST' && url.pathname.match(/^\/boards\/[^/]+\/posts$/)) {
    const user = getSessionUser(request);
    if (!user || user.status !== 'active') {
      respondJson(response, { message: 'active session required' }, 403);
      return;
    }

    const slug = url.pathname.split('/')[2];
    const board = slug ? state.boards[slug] : undefined;
    if (!board) {
      respondJson(response, { message: 'board not found' }, 404);
      return;
    }

    const payload = await readJson(request);
    const post = {
      id: `post-${randomUUID()}`,
      boardSlug: board.slug,
      title: payload.title,
      contentMarkdown: payload.contentMarkdown,
      authorName: user.nickname,
      createdAt: new Date().toISOString(),
      commentIds: [],
    };
    state.posts[post.id] = post;
    board.postIds.unshift(post.id);

    respondJson(response, { id: post.id }, 201);
    return;
  }

  if (method === 'POST' && url.pathname.match(/^\/posts\/[^/]+\/comments$/)) {
    const user = getSessionUser(request);
    if (!user || user.status !== 'active') {
      respondJson(response, { message: 'active session required' }, 403);
      return;
    }

    const postId = url.pathname.split('/')[2];
    const post = postId ? state.posts[postId] : undefined;
    if (!post) {
      respondJson(response, { message: 'post not found' }, 404);
      return;
    }

    const payload = await readJson(request);
    const comment = {
      id: `comment-${randomUUID()}`,
      postId: post.id,
      authorName: user.nickname,
      contentMarkdown: payload.contentMarkdown,
      createdAt: new Date().toISOString(),
    };
    state.comments[comment.id] = comment;
    post.commentIds.push(comment.id);

    respondJson(response, { id: comment.id }, 201);
    return;
  }

  respondJson(response, { message: 'not found' }, 404);
}

function createInitialState() {
  const boards = {
    free: {
      slug: 'free',
      name: '자유 게시판',
      sortOrder: 1,
      isActive: true,
      readRule: 'PUBLIC',
      postIds: ['post-1'],
    },
    staff: {
      slug: 'staff',
      name: '운영 전용',
      sortOrder: 2,
      isActive: true,
      readRule: 'VERIFIED_MEMBER',
      postIds: ['post-hidden-private'],
    },
    archive: {
      slug: 'archive',
      name: '보관 게시판',
      sortOrder: 3,
      isActive: false,
      readRule: 'PUBLIC',
      postIds: ['post-hidden-inactive'],
    },
  };

  const posts = {
    'post-1': {
      id: 'post-1',
      boardSlug: 'free',
      title: 'hello title match',
      contentMarkdown: '# hello markdown body',
      authorName: 'hello-admin',
      createdAt: '2026-04-16T09:00:00.000Z',
      commentIds: ['comment-1'],
    },
    'post-hidden-private': {
      id: 'post-hidden-private',
      boardSlug: 'staff',
      title: 'hello private board match',
      contentMarkdown: '# should stay hidden from search',
      authorName: 'hello-private',
      createdAt: '2026-04-16T09:10:00.000Z',
      commentIds: [],
    },
    'post-hidden-inactive': {
      id: 'post-hidden-inactive',
      boardSlug: 'archive',
      title: 'hello inactive board match',
      contentMarkdown: '# should also stay hidden from search',
      authorName: 'hello-archive',
      createdAt: '2026-04-16T09:20:00.000Z',
      commentIds: [],
    },
  };

  const comments = {
    'comment-1': {
      id: 'comment-1',
      postId: 'post-1',
      authorName: 'reply-user',
      contentMarkdown: '기존 댓글',
      createdAt: '2026-04-16T09:05:00.000Z',
    },
  };

  const users = {
    'admin-user': {
      id: 'admin-user',
      email: 'admin@example.com',
      nickname: 'admin',
      password: 'Password123!',
      status: 'active',
      permissions: ['moderation.manage'],
      verificationToken: 'verify-admin',
    },
  };

  return {
    boardOrder: ['free', 'staff', 'archive'],
    boards,
    posts,
    comments,
    users,
    sessions: {},
  };
}

function isPublicBoard(board) {
  return board.isActive && board.readRule === 'PUBLIC';
}

function matchesSearch(post, query) {
  return (
    post.title.toLowerCase().includes(query) ||
    post.contentMarkdown.toLowerCase().includes(query) ||
    post.authorName.toLowerCase().includes(query)
  );
}

function toBoardPostSummary(post) {
  return {
    id: post.id,
    title: post.title,
    authorName: post.authorName,
    createdAt: post.createdAt,
    commentCount: post.commentIds.length,
  };
}

function toPublicPost(post) {
  const board = state.boards[post.boardSlug];
  return {
    id: post.id,
    title: post.title,
    contentMarkdown: post.contentMarkdown,
    createdAt: post.createdAt,
    authorName: post.authorName,
    board: {
      slug: board.slug,
      name: board.name,
    },
  };
}

function toPublicComment(comment) {
  return {
    id: comment.id,
    authorName: comment.authorName,
    contentMarkdown: comment.contentMarkdown,
    createdAt: comment.createdAt,
  };
}

function toSearchResult(post) {
  const board = state.boards[post.boardSlug];
  return {
    id: post.id,
    title: post.title,
    contentMarkdown: post.contentMarkdown,
    authorName: post.authorName,
    createdAt: post.createdAt,
    board: {
      slug: board.slug,
      name: board.name,
    },
  };
}

function toSessionUser(user) {
  return {
    id: user.id,
    nickname: user.nickname,
    status: user.status,
    permissions: user.permissions,
  };
}

function getSessionUser(request) {
  const cookies = parseCookies(request.headers.cookie ?? '');
  const sessionToken = cookies[sessionCookieName];
  const userId = sessionToken ? state.sessions[sessionToken] : undefined;
  return userId ? state.users[userId] : null;
}

function parseCookies(cookieHeader) {
  return cookieHeader
    .split(';')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .reduce((cookies, chunk) => {
      const separatorIndex = chunk.indexOf('=');
      if (separatorIndex === -1) {
        return cookies;
      }

      cookies[chunk.slice(0, separatorIndex)] = chunk.slice(separatorIndex + 1);
      return cookies;
    }, {});
}

function jsonHeaders(setCookie) {
  return {
    ...corsHeaders(),
    'content-type': 'application/json',
    ...(setCookie ? { 'set-cookie': setCookie } : {}),
  };
}

function corsHeaders() {
  return {
    'access-control-allow-origin': 'http://127.0.0.1:3000',
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
  };
}

function respondJson(response, payload, status = 200, setCookie) {
  response.writeHead(status, jsonHeaders(setCookie));
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}
