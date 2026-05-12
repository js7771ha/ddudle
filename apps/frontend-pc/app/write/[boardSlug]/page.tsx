import Link from 'next/link';
import { AuthGateMessage } from '../../../components/forms/auth-gate-message';
import { WritePostForm } from '../../../components/editor/write-post-form';
import { getPublicBoardTree, type PublicBoardTreeNode } from '../../../lib/api';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

type WritePageProps = {
  params: Promise<{
    boardSlug: string;
  }>;
};

export default async function WritePage({ params }: WritePageProps) {
  const [{ boardSlug }, user, tree] = await Promise.all([params, getSessionUser(), getPublicBoardTree()]);
  const decodedBoardSlug = decodeURIComponent(boardSlug);
  const boardTrail = findBoardTrail(tree.items, decodedBoardSlug);
  const canSubmit = user?.status === 'active';

  return (
    <main style={{ display: 'grid', gap: '20px' }}>
      <header
        data-write-page-header="true"
        style={{
          display: 'grid',
          gap: '6px',
          paddingBottom: '12px',
          borderBottom: '2px solid var(--primary)',
        }}
      >
        <Link
          href={`/${boardTrail.at(-1)?.pathSlug ?? decodedBoardSlug}`}
          style={{
            color: 'var(--primary)',
            fontSize: '28px',
            fontWeight: 900,
            letterSpacing: '-0.04em',
            lineHeight: 1.2,
          }}
        >
          {boardTrail.at(-1)?.name ?? decodedBoardSlug}
        </Link>
      </header>
      {!user ? (
        <section
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            padding: '12px 16px',
            border: '1px solid #d5d9e2',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'grid', gap: '4px' }}>
            <strong style={{ fontSize: '13px', fontWeight: 800 }}>로그인 후 글을 작성할 수 있습니다.</strong>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              에디터는 미리 볼 수 있지만 저장은 로그인 후 가능합니다.
            </span>
          </div>
          <Link className="btn-primary" href="/login">
            로그인으로 이동
          </Link>
        </section>
      ) : null}
      {user && user.status !== 'active' ? <AuthGateMessage status={user.status} /> : null}
      <WritePostForm
        boardSlug={decodedBoardSlug}
        canSubmit={canSubmit}
        submitLockReason={
          !user
            ? '로그인 후 저장할 수 있습니다.'
            : user.status !== 'active'
              ? '이메일 인증이 완료되어야 저장할 수 있습니다.'
              : null
        }
      />
    </main>
  );
}

function findBoardTrail(nodes: PublicBoardTreeNode[], pathSlug: string): PublicBoardTreeNode[] {
  for (const node of nodes) {
    if (node.pathSlug === pathSlug) {
      return [node];
    }

    const childTrail = findBoardTrail(node.children, pathSlug);
    if (childTrail.length > 0) {
      return [node, ...childTrail];
    }
  }

  return [];
}
