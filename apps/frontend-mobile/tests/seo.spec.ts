import { describe, expect, it } from 'vitest';
import { buildMobilePostSeo } from '../lib/seo/build-post-seo';

describe('모바일 SEO 메타데이터', () => {
  it('모바일 게시글은 PC URL을 canonical로 쓴다', () => {
    const seo = buildMobilePostSeo('123', '테스트 글');

    expect(seo.title).toBe('테스트 글');
    expect(seo.alternates?.canonical).toBe('https://www.example.com/post/123');
    expect(seo.alternates?.media).toBeUndefined();
  });
});
