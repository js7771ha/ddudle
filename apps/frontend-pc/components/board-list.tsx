import Link from 'next/link';
import type { PublicBoardSummary } from '../lib/api';

type BoardListProps = {
  boards: PublicBoardSummary[];
  buildBoardHref?: (board: PublicBoardSummary) => string;
};

export function BoardList({ boards, buildBoardHref = defaultBoardHref }: BoardListProps) {
  if (boards.length === 0) {
    return <p>공개 게시판이 아직 없습니다.</p>;
  }

  return (
    <div className="sidebar-widget">
      <ul className="post-list">
        {boards.map((board) => (
          <li key={board.slug} className="post-item">
            <Link href={buildBoardHref(board)} style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
              {board.name}
            </Link>
            <div style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>
              표시: {identityModeLabel[board.identityMode]} | 권한: {writeRuleLabel[board.writeRule]}
            </div>
          </li>
        ))}
      </ul>
    </div>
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

function defaultBoardHref(board: PublicBoardSummary) {
  return `/boards/${board.slug}`;
}
