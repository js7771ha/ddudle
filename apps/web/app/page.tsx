import { Suspense } from 'react';
import { BoardList } from '../components/board-list';
import { getPublicBoards } from '../lib/api';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageShell boards={[]} />}>
      <HomePageContent />
    </Suspense>
  );
}

export async function HomePageContent() {
  const boards = await getPublicBoards();

  return <HomePageShell boards={boards.items} />;
}

function HomePageShell({ boards }: { boards: Awaited<ReturnType<typeof getPublicBoards>>['items'] }) {
  return (
    <main>
      <h1>떠들</h1>
      <p>누구나 읽고, 검증된 회원이 책임 있게 참여하는 커뮤니티.</p>
      <p hidden>ddudle community platform</p>
      <p hidden>Workspace bootstrap complete for the public web shell.</p>
      <BoardList boards={boards} />
    </main>
  );
}
