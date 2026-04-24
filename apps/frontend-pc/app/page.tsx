import { Suspense } from 'react';
import { BoardList } from '../components/board-list';
import { getPublicBoards } from '../lib/api';

export const dynamic = 'force-dynamic';

type HomePageBoard = Awaited<ReturnType<typeof getPublicBoards>>['items'][number];
type HomePageContentOptions = {
  buildBoardHref?: (board: HomePageBoard) => string;
};

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageShell boards={[]} />}>
      <HomePageContent />
    </Suspense>
  );
}

export async function HomePageContent(options: HomePageContentOptions = {}) {
  const boards = await getPublicBoards();

  return <HomePageShell boards={boards.items} buildBoardHref={options.buildBoardHref} />;
}

function HomePageShell({
  boards,
  buildBoardHref,
}: {
  boards: Awaited<ReturnType<typeof getPublicBoards>>['items'];
  buildBoardHref?: (board: HomePageBoard) => string;
}) {
  return (
    <div>
      <section style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 8px 0' }}>커뮤니티 홈</h1>
        <p style={{ color: 'var(--muted-foreground)', margin: 0 }}>누구나 읽고, 검증된 회원이 책임 있게 참여하는 공간입니다.</p>
      </section>
      
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>게시판 바로가기</h2>
        </div>
        <BoardList boards={boards} buildBoardHref={buildBoardHref} />
      </section>

      <section style={{ marginTop: '32px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>실시간 화제</h2>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '40px', textAlign: 'center', color: 'var(--muted-foreground)' }}>
          준비 중인 기능입니다. 곧 업데이트될 예정입니다.
        </div>
      </section>
    </div>
  );
}
