'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';

export function LoginForm({ verifyToken }: { verifyToken?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await submitLoginRequest(fetch, { email, password });

      if (!response.ok) {
        setMessage('로그인에 실패했습니다. 이메일과 비밀번호를 다시 확인해 주세요.');
        return;
      }

      router.push(getLoginSuccessRedirectPath(verifyToken));
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
      <label style={{ display: 'grid', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
        이메일
        <input
          autoComplete="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          style={{ boxSizing: 'border-box', width: '100%', padding: '12px 14px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '14px' }}
          required
          type="email"
          value={email}
        />
      </label>
      <label style={{ display: 'grid', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
        비밀번호
        <input
          autoComplete="current-password"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          style={{ boxSizing: 'border-box', width: '100%', padding: '12px 14px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '14px' }}
          required
          type="password"
          value={password}
        />
      </label>
      <button className="btn-primary" disabled={isSubmitting} type="submit" style={{ width: '100%', boxSizing: 'border-box', padding: '12px 16px' }}>
        {isSubmitting ? '로그인 중...' : '로그인'}
      </button>
      {message ? <p aria-live="polite" style={{ margin: 0, color: 'var(--danger)', fontSize: '13px' }}>{message}</p> : null}
    </form>
  );
}

export function submitLoginRequest(
  fetchFn: typeof fetch,
  credentials: {
    email: string;
    password: string;
  },
) {
  return fetchFn(`${getApiBaseUrl()}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });
}

export function getLoginSuccessRedirectPath(verifyToken?: string) {
  if (!verifyToken) {
    return '/mypage';
  }

  return `/verify-email?token=${encodeURIComponent(verifyToken)}`;
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
