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
    <form onSubmit={handleSubmit} style={formStyle}>
      <label data-auth-field="email" data-auth-label-layout="stacked" style={fieldStyle}>
        이메일
        <input
          autoComplete="email"
          name="email"
          onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          style={inputStyle}
          required
          type="email"
          value={form.email}
        />
      </label>
      <label data-auth-field="nickname" data-auth-label-layout="stacked" style={fieldStyle}>
        닉네임
        <input
          name="nickname"
          onChange={(event) =>
            setForm((current) => ({ ...current, nickname: event.target.value }))
          }
          style={inputStyle}
          required
          value={form.nickname}
        />
      </label>
      <label data-auth-field="password" data-auth-label-layout="stacked" style={fieldStyle}>
        비밀번호
        <input
          autoComplete="new-password"
          name="password"
          onChange={(event) =>
            setForm((current) => ({ ...current, password: event.target.value }))
          }
          style={inputStyle}
          required
          type="password"
          value={form.password}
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
        {isSubmitting ? '가입 중...' : '회원가입'}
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
