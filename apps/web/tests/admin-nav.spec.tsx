import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AdminNav } from '../components/admin/admin-nav';

describe('admin nav', () => {
  it('only shows entries allowed by permission', () => {
    const html = renderToStaticMarkup(
      createElement(AdminNav, {
        permissions: ['board.manage'],
      }),
    );

    expect(html).toContain('게시판 관리');
    expect(html).not.toContain('회원 관리');
    expect(html).not.toContain('신고 검토');
    expect(html).not.toContain('광고 정책');
  });

  it('shows every admin section granted to the operator', () => {
    const html = renderToStaticMarkup(
      createElement(AdminNav, {
        permissions: ['member.manage', 'moderation.manage', 'ads.manage'],
      }),
    );

    expect(html).not.toContain('게시판 관리');
    expect(html).toContain('회원 관리');
    expect(html).toContain('신고 검토');
    expect(html).toContain('광고 정책');
  });
});
