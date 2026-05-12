'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getClientApiBaseUrl } from '../lib/runtime-config';

type HeaderUserMenuProps = {
  nickname: string;
  canAccessAdmin: boolean;
};

type NavigationLike = {
  push(path: string): void;
  refresh(): void;
};

export function HeaderUserMenu({ nickname, canAccessAdmin }: HeaderUserMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const firstActionRef = useRef<HTMLAnchorElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    firstActionRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  async function handleLogout() {
    setMessage(null);

    const ok = await executeLogoutAction(fetch, router);

    if (!ok) {
      setMessage('로그아웃에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      return;
    }

    setIsOpen(false);
  }

  return (
    <div ref={menuRef} style={menuWrapperStyle}>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => {
          setMessage(null);
          setIsOpen((current) => !current);
        }}
        style={triggerButtonStyle}
        type="button"
      >
        {nickname}
      </button>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="회원 메뉴 열기"
        onClick={() => {
          setMessage(null);
          setIsOpen((current) => !current);
        }}
        style={chevronButtonStyle}
        type="button"
      >
        ▾
      </button>
      {isOpen ? (
        <div style={menuPanelAnchorStyle}>
          <MemberMenuDialog
            canAccessAdmin={canAccessAdmin}
            firstActionRef={firstActionRef}
            message={message}
            onClose={() => setIsOpen(false)}
            onLogout={handleLogout}
          />
        </div>
      ) : null}
    </div>
  );
}

type MemberMenuDialogProps = {
  canAccessAdmin: boolean;
  firstActionRef?: React.RefObject<HTMLAnchorElement | null>;
  message?: string | null;
  onClose: () => void;
  onLogout: () => void;
};

export function MemberMenuDialog({
  canAccessAdmin,
  firstActionRef,
  message,
  onClose,
  onLogout,
}: MemberMenuDialogProps) {
  return (
    <section
      aria-label="회원 메뉴"
      role="menu"
      style={dialogStyle}
    >
      <div style={{ display: 'grid', gap: '8px' }}>
        <Link href="/mypage" onClick={onClose} ref={firstActionRef} role="menuitem" style={menuLinkStyle}>
          마이페이지 가기
        </Link>
        {canAccessAdmin ? (
          <Link href="/admin" onClick={onClose} role="menuitem" style={menuLinkStyle}>
            Admin
          </Link>
        ) : null}
        <button onClick={onLogout} role="menuitem" style={logoutButtonStyle} type="button">
          로그아웃
        </button>
      </div>
      {message ? <p aria-live="polite" style={messageStyle}>{message}</p> : null}
    </section>
  );
}

export async function submitLogoutRequest(fetchFn: typeof fetch) {
  return fetchFn(`${getApiBaseUrl()}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

export async function executeLogoutAction(
  fetchFn: typeof fetch,
  navigation: NavigationLike,
) {
  const response = await submitLogoutRequest(fetchFn);

  if (!response.ok) {
    return false;
  }

  navigation.push('/');
  navigation.refresh();
  return true;
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}

const triggerButtonStyle = {
  padding: '0',
  border: 'none',
  background: 'transparent',
  color: 'var(--text-secondary)',
  fontSize: '12px',
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
} satisfies React.CSSProperties;

const menuWrapperStyle = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
} satisfies React.CSSProperties;

const chevronButtonStyle = {
  width: '18px',
  height: '18px',
  padding: '0',
  border: 'none',
  background: 'transparent',
  color: 'var(--text-secondary)',
  fontSize: '10px',
  cursor: 'pointer',
  lineHeight: 1,
} satisfies React.CSSProperties;

const menuPanelAnchorStyle = {
  position: 'absolute',
  top: 'calc(100% + 8px)',
  right: 0,
  zIndex: 300,
} satisfies React.CSSProperties;

const dialogStyle = {
  width: '220px',
  display: 'grid',
  gap: '10px',
  padding: '10px',
  borderRadius: '4px',
  border: '1px solid rgba(148, 163, 184, 0.2)',
  background: '#ffffff',
  boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
} satisfies React.CSSProperties;

const menuLinkStyle = {
  display: 'flex',
  alignItems: 'center',
  minHeight: '38px',
  padding: '0 12px',
  borderRadius: '2px',
  background: 'var(--bg-sub)',
  color: 'var(--text-primary)',
  fontSize: '13px',
  fontWeight: 700,
  textDecoration: 'none',
} satisfies React.CSSProperties;

const logoutButtonStyle = {
  minHeight: '38px',
  padding: '0 12px',
  border: '1px solid rgba(220, 38, 38, 0.18)',
  borderRadius: '2px',
  background: '#fff5f5',
  color: 'var(--danger)',
  fontSize: '13px',
  fontWeight: 700,
  textAlign: 'left',
  cursor: 'pointer',
} satisfies React.CSSProperties;

const messageStyle = {
  margin: 0,
  color: 'var(--danger)',
  fontSize: '12px',
  lineHeight: 1.5,
} satisfies React.CSSProperties;
