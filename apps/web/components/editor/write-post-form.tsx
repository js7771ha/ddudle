'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MarkdownEditor } from './markdown-editor';

type WritePostFormProps = {
  boardSlug: string;
};

export function WritePostForm({ boardSlug }: WritePostFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch(`${getApiBaseUrl()}/boards/${boardSlug}/posts`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          title,
          contentMarkdown,
        }),
      });

      if (!response.ok) {
        setMessage('게시글 저장에 실패했습니다. 입력값이나 로그인 상태를 확인해 주세요.');
        return;
      }

      const data = (await response.json()) as { id: string };
      router.push(`/posts/${data.id}`);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        제목
        <input
          name="title"
          onChange={(event) => setTitle(event.target.value)}
          required
          value={title}
        />
      </label>
      <MarkdownEditor onChange={setContentMarkdown} value={contentMarkdown} />
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? '저장 중...' : '게시글 작성'}
      </button>
      {message ? <p aria-live="polite">{message}</p> : null}
    </form>
  );
}

function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
}
