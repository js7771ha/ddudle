import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CommentForm } from '../components/comment/comment-form';
import { MarkdownEditor } from '../components/editor/markdown-editor';
import { WritePostForm } from '../components/editor/write-post-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: () => undefined,
    refresh: () => undefined,
  }),
}));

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

  it('renders attachment inputs for post and comment authoring', () => {
    const postHtml = renderToStaticMarkup(
      createElement(WritePostForm, {
        boardSlug: 'free',
      }),
    );
    const commentHtml = renderToStaticMarkup(
      createElement(CommentForm, {
        canWrite: true,
        postId: 'post-1',
      }),
    );

    expect(postHtml).toContain('type="file"');
    expect(postHtml).toContain('이미지 첨부');
    expect(commentHtml).toContain('type="file"');
    expect(commentHtml).toContain('이미지 첨부');
  });
});
