'use client';

import { useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';

type ReportFormProps = {
  targetId: number;
  targetType: 'POST' | 'COMMENT';
};

export function ReportForm({ targetId, targetType }: ReportFormProps) {
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch(`${getApiBaseUrl()}/reports`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          targetId,
          targetType,
          reason,
        }),
      });

      if (!response.ok) {
        setMessage('신고 접수에 실패했습니다. 로그인 상태와 내용을 확인해 주세요.');
        return;
      }

      setReason('');
      setMessage('신고가 접수되었습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        신고 사유
        <input
          name="reason"
          onChange={(event) => setReason(event.target.value)}
          required
          value={reason}
        />
      </label>
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? '신고 접수 중...' : '신고하기'}
      </button>
      {message ? <p aria-live="polite">{message}</p> : null}
    </form>
  );
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
