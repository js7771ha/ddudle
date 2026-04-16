import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CommentForm } from '../components/comment/comment-form';
import { MarkdownEditor } from '../components/editor/markdown-editor';

describe('editor flows', () => {
  it('shows markdown preview content', () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownEditor, {
        value: '# 제목',
        onChange: () => undefined,
      }),
    );

    expect(html).toContain('제목');
    expect(html).toContain('미리보기');
  });

  it('shows the auth gate when commenting is not allowed', () => {
    const html = renderToStaticMarkup(
      createElement(CommentForm, {
        canWrite: false,
        postId: 'post-1',
      }),
    );

    expect(html).toContain('로그인하고 이메일 인증을 완료해야 댓글을 작성할 수 있습니다.');
  });
});
