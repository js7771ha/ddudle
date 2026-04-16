import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdSlot } from '../../../components/ad-slot';
import { PostList } from '../../../components/post-list';
import { ApiRequestError, getPublicBoardPage } from '../../../lib/api';

export const dynamic = 'force-dynamic';

type BoardPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function BoardPage({ params }: BoardPageProps) {
  const { slug } = await params;

  try {
    const data = await getPublicBoardPage(slug);

    return (
      <main>
        <p>
          <Link href="/">전체 게시판</Link>
        </p>
        <header>
          <h1>{data.board.name}</h1>
          <p>표시 방식: {identityModeLabel[data.board.identityMode]}</p>
          <p>작성 권한: {writeRuleLabel[data.board.writeRule]}</p>
        </header>
        <AdSlot enabled={data.adPolicy.showTopAd} slotId={`board-top-${data.board.slug}`} />
        <PostList posts={data.posts} />
        <AdSlot
          enabled={data.adPolicy.showListMiddleAd}
          slotId={`board-list-middle-${data.board.slug}`}
        />
        <AdSlot enabled={data.adPolicy.showBottomAd} slotId={`board-bottom-${data.board.slug}`} />
      </main>
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}

const identityModeLabel = {
  NICKNAME: '닉네임 공개',
  PUBLIC_ANONYMOUS: '익명 공개',
  REAL_NAME: '실명 공개',
} as const;

const writeRuleLabel = {
  VERIFIED_MEMBER: '검증 회원 작성',
} as const;
