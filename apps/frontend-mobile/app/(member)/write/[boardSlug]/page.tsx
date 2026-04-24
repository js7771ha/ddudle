import Link from 'next/link';
import { getSessionUser } from '../../../../lib/auth';

type WritePageProps = {
  params: Promise<{
    boardSlug: string;
  }>;
};

export default async function WritePage({ params }: WritePageProps) {
  const [{ boardSlug }, user] = await Promise.all([params, getSessionUser()]);

  if (!user) {
    return (
      <main style={{ display: 'grid', gap: '12px' }}>
        <h1 style={{ margin: 0, fontSize: '28px' }}>글쓰기</h1>
        <p style={{ margin: 0, color: '#667085' }}>로그인 후 글을 작성할 수 있습니다.</p>
        <p style={{ margin: 0 }}>
          <Link href="/login" style={{ color: '#1d4ed8', fontWeight: 700 }}>로그인으로 이동</Link>
        </p>
      </main>
    );
  }

  if (user.status !== 'active') {
    return (
      <main style={{ display: 'grid', gap: '12px' }}>
        <h1 style={{ margin: 0, fontSize: '28px' }}>글쓰기</h1>
        <p style={{ margin: 0, color: '#667085' }}>이메일 인증 후 작성할 수 있습니다.</p>
      </main>
    );
  }

  return (
    <main style={{ display: 'grid', gap: '16px' }}>
      <header style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#475467' }}>작성</p>
        <h1 style={{ margin: 0, fontSize: '28px' }}>모바일 글쓰기</h1>
        <p style={{ margin: 0, color: '#667085' }}>게시판 `{boardSlug}`에 올릴 초안 구조만 우선 제공합니다.</p>
      </header>

      <section style={cardStyle}>
        <label style={{ display: 'grid', gap: '6px' }}>
          <span style={{ fontSize: '14px', color: '#344054' }}>제목</span>
          <input type="text" name="title" placeholder="제목을 입력하세요" style={inputStyle} />
        </label>
        <label style={{ display: 'grid', gap: '6px', marginTop: '12px' }}>
          <span style={{ fontSize: '14px', color: '#344054' }}>본문</span>
          <textarea name="content" rows={8} placeholder="모바일 게시글 초안" style={textareaStyle} />
        </label>
      </section>
    </main>
  );
}

const cardStyle = {
  padding: '18px 16px',
  borderRadius: '18px',
  background: '#ffffff',
  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
} satisfies React.CSSProperties;

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '14px',
  border: '1px solid #d0d5dd',
  fontSize: '16px',
} satisfies React.CSSProperties;

const textareaStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '14px',
  border: '1px solid #d0d5dd',
  fontSize: '16px',
  resize: 'vertical',
} satisfies React.CSSProperties;
