import Link from 'next/link';
import { AuthGateMessage } from '../../../components/forms/auth-gate-message';
import { WritePostForm } from '../../../components/editor/write-post-form';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

type WritePageProps = {
  params: Promise<{
    boardSlug: string;
  }>;
};

export default async function WritePage({ params }: WritePageProps) {
  const [{ boardSlug }, user] = await Promise.all([params, getSessionUser()]);

  if (!user) {
    return (
      <main>
        <h1>글쓰기</h1>
        <p>로그인 후 글을 작성할 수 있습니다.</p>
        <p>
          <Link href="/login">로그인으로 이동</Link>
        </p>
      </main>
    );
  }

  if (user.status !== 'active') {
    return (
      <main>
        <h1>글쓰기</h1>
        <AuthGateMessage status={user.status} />
      </main>
    );
  }

  return (
    <main>
      <h1>게시글 작성</h1>
      <p>게시판: {boardSlug}</p>
      <WritePostForm boardSlug={boardSlug} />
    </main>
  );
}
