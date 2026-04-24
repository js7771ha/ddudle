'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { getClientApiBaseUrl } from '@ddudle/shared-config/env';

export function MobileLoginForm() {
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
      const response = await submitMobileLoginRequest(fetch, { email, password });

      if (!response.ok) {
        setMessage('로그인에 실패했습니다. 이메일과 비밀번호를 다시 확인해 주세요.');
        return;
      }

      router.push('/mypage');
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={formStyle}>
      <label style={fieldStyle}>
        <span>이메일</span>
        <input
          type="email"
          name="email"
          placeholder="member@ddudle.com"
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
          style={inputStyle}
          value={email}
        />
      </label>
      <label style={fieldStyle}>
        <span>비밀번호</span>
        <input
          type="password"
          name="password"
          placeholder="비밀번호를 입력하세요"
          autoComplete="current-password"
          onChange={(event) => setPassword(event.target.value)}
          style={inputStyle}
          value={password}
        />
      </label>
      <button disabled={isSubmitting} type="submit" style={buttonStyle}>
        {isSubmitting ? '로그인 중...' : '로그인'}
      </button>
      {message ? <p aria-live="polite" style={messageStyle}>{message}</p> : null}
    </form>
  );
}

export function submitMobileLoginRequest(
  fetchFn: typeof fetch,
  credentials: {
    email: string;
    password: string;
  },
) {
  return fetchFn(`${getClientApiBaseUrl()}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });
}

const formStyle = {
  display: 'grid',
  gap: '12px',
} satisfies React.CSSProperties;

const fieldStyle = {
  display: 'grid',
  gap: '6px',
  fontSize: '14px',
  color: '#344054',
} satisfies React.CSSProperties;

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '14px',
  border: '1px solid #d0d5dd',
  fontSize: '16px',
  background: '#ffffff',
} satisfies React.CSSProperties;

const buttonStyle = {
  padding: '14px 16px',
  borderRadius: '14px',
  border: 'none',
  background: '#1d4ed8',
  color: '#f8fafc',
  fontSize: '16px',
  fontWeight: 700,
} satisfies React.CSSProperties;

const messageStyle = {
  margin: 0,
  color: '#b42318',
  fontSize: '13px',
} satisfies React.CSSProperties;
