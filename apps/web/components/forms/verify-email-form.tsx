'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';

export function VerifyEmailForm({ token }: { token: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await submitVerifyEmailRequest(fetch, token);

      if (!response.ok) {
        setMessage('이메일 인증 상태를 갱신하지 못했습니다. 다시 시도해 주세요.');
        return;
      }

      router.push('/mypage');
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? '확인 중...' : '이메일 인증 완료 처리'}
      </button>
      {message ? <p aria-live="polite">{message}</p> : null}
    </form>
  );
}

export function submitVerifyEmailRequest(fetchFn: typeof fetch, token: string) {
  return fetchFn(`${getApiBaseUrl()}/auth/verify-email`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ token }),
  });
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
