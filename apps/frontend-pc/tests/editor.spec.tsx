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
    expect(html).toContain('data-markdown-toolbar="true"');
    expect(html).toContain('말머리');
    expect(html).toContain('목록');
  });

  it('shows the auth gate when commenting is not allowed', () => {
    const html = renderToStaticMarkup(
      createElement(CommentForm, {
        canWrite: false,
        postId: '1',
      }),
    );

    expect(html).toContain('로그인하고 이메일 인증을 완료해야 댓글을 작성할 수 있습니다.');
  });

  it('renders inline-image capable post editor and comment attachments', () => {
    const postHtml = renderToStaticMarkup(
      createElement(WritePostForm, {
        boardSlug: 'free',
      }),
    );
    const commentHtml = renderToStaticMarkup(
      createElement(CommentForm, {
        canWrite: true,
        postId: '1',
      }),
    );

    expect(postHtml).toContain('type="file"');
    expect(postHtml).toContain('data-write-post-form="true"');
    expect(postHtml).toContain('data-write-post-title-field="true"');
    expect(postHtml).toContain('data-rich-text-shell="true"');
    expect(postHtml).toContain('simple-editor-wrapper');
    expect(postHtml).toContain('simple-editor-content');
    expect(postHtml).toContain('data-rich-text-toolbar="true"');
    expect(postHtml).toContain('data-rich-text-canvas="true"');
    expect(postHtml).toContain('aria-label="굵게"');
    expect(postHtml).toContain('aria-label="되돌리기"');
    expect(postHtml).toContain('aria-label="링크"');
    expect(postHtml).toContain('aria-label="이미지"');
    expect(postHtml).toContain('제목 1');
    expect(postHtml).toContain('정렬');
    expect(postHtml).not.toContain('data-write-post-attachments="true"');
    expect(postHtml).toContain('data-write-post-actions="true"');
    expect(postHtml).toContain('data-write-post-guidance="true"');
    expect(postHtml).toContain('저작권');
    expect(postHtml).toContain('취소');
    expect(postHtml).toContain('등록');
    expect(commentHtml).toContain('type="file"');
    expect(commentHtml).toContain('이미지 첨부');
  });
});
