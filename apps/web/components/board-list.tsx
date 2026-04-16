import Link from 'next/link';
import type { PublicBoardSummary } from '../lib/api';

type BoardListProps = {
  boards: PublicBoardSummary[];
};

export function BoardList({ boards }: BoardListProps) {
  if (boards.length === 0) {
    return <p>공개 게시판이 아직 없습니다.</p>;
  }

  return (
    <section aria-labelledby="public-boards-heading">
      <h2 id="public-boards-heading">공개 게시판</h2>
      <ul>
        {boards.map((board) => (
          <li key={board.slug}>
            <Link href={`/boards/${board.slug}`}>{board.name}</Link>
            <div>표시 방식: {identityModeLabel[board.identityMode]}</div>
            <div>작성 권한: {writeRuleLabel[board.writeRule]}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const identityModeLabel = {
  NICKNAME: '닉네임 공개',
  PUBLIC_ANONYMOUS: '익명 공개',
  REAL_NAME: '실명 공개',
} as const;

const writeRuleLabel = {
  VERIFIED_MEMBER: '검증 회원 작성',
} as const;
