'use client';

import { useState } from 'react';
import { MarkdownEditor } from '../editor/markdown-editor';

type CommentFormProps = {
  canWrite: boolean;
  postId: string;
};

export function CommentForm({ canWrite, postId }: CommentFormProps) {
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!canWrite) {
    return <p>로그인하고 이메일 인증을 완료해야 댓글을 작성할 수 있습니다.</p>;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch(`${getApiBaseUrl()}/posts/${postId}/comments`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({ contentMarkdown }),
      });

      if (!response.ok) {
        setMessage('댓글 저장에 실패했습니다. 로그인 상태와 내용을 확인해 주세요.');
        return;
      }

      setContentMarkdown('');
      setMessage('댓글이 저장되었습니다. 새로고침하면 반영된 내용을 확인할 수 있습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <MarkdownEditor onChange={setContentMarkdown} value={contentMarkdown} />
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? '댓글 저장 중...' : '댓글 작성'}
      </button>
      {message ? <p aria-live="polite">{message}</p> : null}
    </form>
  );
}

function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
}
