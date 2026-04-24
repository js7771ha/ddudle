import { describe, expect, it } from 'vitest';
import { buildPcPostSeo } from '../lib/seo/build-post-seo';

describe('PC SEO 메타데이터', () => {
  it('PC 게시글은 자신을 canonical로 쓰고 모바일 alternate를 제공한다', () => {
    const seo = buildPcPostSeo('123', '테스트 글');

    expect(seo.title).toBe('테스트 글');
    expect(seo.alternates?.canonical).toBe('https://www.example.com/post/123');
    expect(seo.alternates?.media?.['only screen and (max-width: 768px)']).toBe(
      'https://m.example.com/post/123',
    );
  });
});
