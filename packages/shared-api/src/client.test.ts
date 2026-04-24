import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from './client';

describe('공유 API 클라이언트', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('서버 쿠키 헤더를 그대로 전달한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });

    vi.stubGlobal('fetch', fetchMock);

    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      cookieHeader: 'auth_session=abc',
    });

    await client.get('/auth/me');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          cookie: 'auth_session=abc',
        }),
      }),
    );
  });
});
