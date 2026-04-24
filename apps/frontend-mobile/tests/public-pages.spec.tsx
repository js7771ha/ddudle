import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import RootLayout, { metadata } from '../app/layout';
import HomePage from '../app/(public)/home/page';
import BoardPage from '../app/(public)/board/[id]/page';
import PostPage from '../app/(public)/post/[id]/page';

describe('frontend-mobile public pages', () => {
  it('renders the mobile shell around the home page', async () => {
    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePage() }),
    );

    expect(metadata.title).toBe('떠들 모바일');
    expect(html).toContain('lang="ko"');
    expect(html).toContain('data-platform="mobile"');
    expect(html).toContain('떠들 모바일');
    expect(html).toContain('홈');
    expect(html).toContain('손안에서 빠르게 읽는 떠들 공개 피드');
  });

  it('renders the board page with the selected board id', async () => {
    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ id: 'free' }),
      }),
    );

    expect(html).toContain('게시판 free');
    expect(html).toContain('모바일 공개 게시판');
    expect(html).toContain('/post/free-hot');
  });

  it('renders the post page with a mobile-first reading layout', async () => {
    const html = renderToStaticMarkup(
      await PostPage({
        params: Promise.resolve({ id: 'free-hot' }),
      }),
    );

    expect(html).toContain('게시글 free-hot');
    expect(html).toContain('모바일 본문 미리보기');
    expect(html).toContain('/board/free');
  });
});
