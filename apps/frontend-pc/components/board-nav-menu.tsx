'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

export type HeaderBoardMenuItem = {
  slug: string;
  name: string;
  pathSlug: string;
  children?: HeaderBoardMenuItem[];
};

type BoardNavMenuProps = {
  boards: HeaderBoardMenuItem[];
};

export function BoardNavMenu({ boards }: BoardNavMenuProps) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [activeChildSlug, setActiveChildSlug] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const openBoard = useMemo(
    () => boards.find((board) => board.slug === openSlug) ?? null,
    [boards, openSlug],
  );

  const activeChild = useMemo(
    () => openBoard?.children?.find((child) => child.slug === activeChildSlug)
      ?? openBoard?.children?.[0]
      ?? null,
    [activeChildSlug, openBoard],
  );

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpenSlug(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenSlug(null);
      }
    }

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      data-board-nav-menu="true"
      style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '14px' }}
    >
      <Link href="/boards" onClick={() => setOpenSlug(null)} style={{ ...navLinkStyle, fontWeight: 700 }}>
        전체 게시판
      </Link>
      {boards.map((board) => {
        const hasChildren = Boolean(board.children?.length);
        const isOpen = openSlug === board.slug;

        if (!hasChildren) {
          return (
            <Link key={board.slug} href={`/${board.pathSlug}`} onClick={() => setOpenSlug(null)} style={navLinkStyle}>
              {board.name}
            </Link>
          );
        }

        return (
          <div key={board.slug} style={{ position: 'relative' }}>
            <button
              aria-expanded={isOpen}
              aria-haspopup="menu"
              data-board-nav-trigger="true"
              onClick={() => {
                setOpenSlug((current) => (current === board.slug ? null : board.slug));
                setActiveChildSlug(board.children?.[0]?.slug ?? null);
              }}
              style={{
                ...navButtonStyle,
                color: isOpen ? '#ffdd7a' : '#ffffff',
              }}
              type="button"
            >
              {board.name}
            </button>
            {isOpen && openBoard?.slug === board.slug && activeChild ? (
              <div
                data-board-nav-panel="true"
                style={panelStyle}
              >
                <div style={panelHeaderStyle}>{openBoard.name}</div>
                <div style={panelBodyStyle}>
                  <div style={panelSidebarStyle}>
                    {openBoard.children?.map((child) => {
                      const isActive = activeChild.slug === child.slug;

                      return (
                        <Link
                          key={child.slug}
                          href={`/${child.pathSlug}`}
                          onMouseEnter={() => setActiveChildSlug(child.slug)}
                          onClick={(event) => {
                            if (child.children?.length) {
                              event.preventDefault();
                              setActiveChildSlug(child.slug);
                            } else {
                              setOpenSlug(null);
                            }
                          }}
                          style={{
                            ...categoryLinkStyle,
                            background: isActive ? '#ffffff' : 'transparent',
                            fontWeight: isActive ? 700 : 500,
                          }}
                        >
                          {child.name}
                        </Link>
                      );
                    })}
                  </div>
                  <div style={leafGridStyle}>
                    {activeChild.children?.map((leaf) => (
                      <Link
                        key={leaf.slug}
                        href={`/${leaf.pathSlug}`}
                        onClick={() => setOpenSlug(null)}
                        style={leafLinkStyle}
                      >
                        {leaf.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
      <span
        style={{
          width: '1px',
          alignSelf: 'stretch',
          background: 'rgba(255,255,255,0.28)',
          margin: '8px 4px',
        }}
      />
      <Link href="/search" onClick={() => setOpenSlug(null)} style={{ ...navLinkStyle, fontWeight: 700, padding: '8px 10px' }}>
        통합 검색
      </Link>
      <Link href="/mypage" onClick={() => setOpenSlug(null)} style={{ ...navLinkStyle, fontWeight: 700, padding: '8px 10px' }}>
        마이페이지
      </Link>
    </div>
  );
}

const navLinkStyle = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#ffffff',
  padding: '0',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
} satisfies React.CSSProperties;

const navButtonStyle = {
  border: 'none',
  padding: '0',
  background: 'transparent',
  fontSize: '13px',
  fontWeight: 700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
} satisfies React.CSSProperties;

const panelStyle = {
  position: 'absolute',
  top: 'calc(100% + 9px)',
  left: '0',
  minWidth: '420px',
  border: '1px solid #cfd6e3',
  background: '#ffffff',
  boxShadow: '0 10px 20px rgba(15,23,42,0.14)',
  zIndex: 50,
} satisfies React.CSSProperties;

const panelHeaderStyle = {
  padding: '8px 12px',
  borderBottom: '1px solid #d7dce5',
  fontWeight: 800,
  background: '#f7f8fb',
  color: '#111827',
  fontSize: '13px',
} satisfies React.CSSProperties;

const panelBodyStyle = {
  display: 'grid',
  gridTemplateColumns: '150px 1fr',
} satisfies React.CSSProperties;

const panelSidebarStyle = {
  borderRight: '1px solid #eceff4',
  background: '#f8fafc',
} satisfies React.CSSProperties;

const categoryLinkStyle = {
  display: 'block',
  padding: '8px 12px',
  borderBottom: '1px solid #eceff4',
  color: '#111827',
  textDecoration: 'none',
  fontSize: '12px',
} satisfies React.CSSProperties;

const leafGridStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '6px 10px',
  alignContent: 'start',
  padding: '10px 12px',
} satisfies React.CSSProperties;

const leafLinkStyle = {
  display: 'inline-block',
  padding: '2px 6px',
  border: '1px solid #e5e7eb',
  background: '#f8fafc',
  borderRadius: '2px',
  color: '#334155',
  textDecoration: 'none',
  fontSize: '11px',
  lineHeight: 1.45,
} satisfies React.CSSProperties;
