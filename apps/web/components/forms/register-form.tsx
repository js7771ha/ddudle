'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: '',
    nickname: '',
    password: '',
  });
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await submitRegisterRequest(fetch, form);

      if (!response.ok) {
        setMessage('회원가입에 실패했습니다. 입력값을 다시 확인해 주세요.');
        return;
      }

      const data = (await response.json()) as {
        verificationToken?: string;
      };

      router.push(getRegisterSuccessRedirectPath(data.verificationToken));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        이메일
        <input
          autoComplete="email"
          name="email"
          onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          required
          type="email"
          value={form.email}
        />
      </label>
      <label>
        닉네임
        <input
          name="nickname"
          onChange={(event) =>
            setForm((current) => ({ ...current, nickname: event.target.value }))
          }
          required
          value={form.nickname}
        />
      </label>
      <label>
        비밀번호
        <input
          autoComplete="new-password"
          name="password"
          onChange={(event) =>
            setForm((current) => ({ ...current, password: event.target.value }))
          }
          required
          type="password"
          value={form.password}
        />
      </label>
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? '가입 중...' : '회원가입'}
      </button>
      {message ? <p aria-live="polite">{message}</p> : null}
    </form>
  );
}

export function submitRegisterRequest(
  fetchFn: typeof fetch,
  payload: {
    email: string;
    nickname: string;
    password: string;
  },
) {
  return fetchFn(`${getApiBaseUrl()}/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export function getRegisterSuccessRedirectPath(verificationToken?: string) {
  if (!verificationToken) {
    return '/login';
  }

  return `/login?verifyToken=${encodeURIComponent(verificationToken)}`;
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
