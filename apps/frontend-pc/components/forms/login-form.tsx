'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';

const formStyle = {
  display: 'grid',
  gap: '16px',
} as const;

const fieldStyle = {
  display: 'grid',
  gap: '8px',
  fontSize: '13px',
  fontWeight: 700,
  color: 'var(--text-secondary)',
} as const;

const inputStyle = {
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '48px',
  padding: '12px 14px',
  border: '1px solid rgba(148, 163, 184, 0.24)',
  borderRadius: '14px',
  background: '#f8fafc',
  fontSize: '14px',
  color: 'var(--text-primary)',
} as const;

const submitStyle = {
  width: '100%',
  minHeight: '48px',
  boxSizing: 'border-box',
  padding: '12px 16px',
  borderRadius: '14px',
} as const;

const messageStyle = {
  margin: 0,
  minHeight: '24px',
  fontSize: '13px',
  color: 'var(--danger)',
  visibility: 'hidden',
} as const;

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
    <form onSubmit={handleSubmit} style={formStyle}>
      <label data-auth-field="email" data-auth-label-layout="stacked" style={fieldStyle}>
        이메일
        <input
          autoComplete="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          style={inputStyle}
          required
          type="email"
          value={email}
        />
      </label>
      <label data-auth-field="password" data-auth-label-layout="stacked" style={fieldStyle}>
        비밀번호
        <input
          autoComplete="current-password"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          style={inputStyle}
          required
          type="password"
          value={password}
        />
      </label>
      <button
        className="btn-primary"
        data-auth-submit="true"
        data-auth-submit-width="full"
        disabled={isSubmitting}
        type="submit"
        style={submitStyle}
      >
        {isSubmitting ? '로그인 중...' : '로그인'}
      </button>
      <p
        aria-live="polite"
        data-auth-message-slot="true"
        style={{
          ...messageStyle,
          visibility: message ? 'visible' : 'hidden',
        }}
      >
        {message ?? ' '}
      </p>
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
