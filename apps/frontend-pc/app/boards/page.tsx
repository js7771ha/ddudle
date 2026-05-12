import Link from 'next/link';
import { getPublicBoardTree } from '../../lib/api';

export const dynamic = 'force-dynamic';

export default async function AllBoardsPage() {
  const data = await getPublicBoardTree();

  return (
    <main data-all-boards-page="true" style={{ display: 'grid', gap: '20px' }}>
      <header style={{ display: 'grid', gap: '6px' }}>
        <p style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: 'var(--primary)' }}>ALL BOARDS</p>
        <h1 style={{ margin: 0, fontSize: '26px', letterSpacing: '-0.03em' }}>전체 게시판</h1>
        <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: '#667085' }}>
          메인 게시판 아래의 카테고리와 대표 갤러리를 한 번에 탐색할 수 있습니다.
        </p>
      </header>

      {data.items.map((root) => (
        <section
          key={root.pathSlug}
          data-all-board-root={root.slug}
          className="dc-list-shell"
          style={{ display: 'grid', gap: 0 }}
        >
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #d5d9e2', fontWeight: 800 }}>
            {root.name}
          </div>
          {root.children.map((category) => (
            <div key={category.pathSlug} className="dc-all-board-row">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <strong style={{ fontSize: '13px' }}>{category.name}</strong>
                <span style={{ fontSize: '10px', color: '#667085' }}>{category.children.length}개</span>
              </div>
              <div className="dc-list-meta" style={{ marginTop: '3px', display: 'flex', flexWrap: 'wrap', gap: '6px 10px' }}>
                {category.children.map((board) => (
                  <Link
                    key={board.pathSlug}
                    href={`/${board.pathSlug}`}
                    className="dc-all-board-link"
                    style={{ fontSize: '11px', lineHeight: 1.45 }}
                  >
                    {board.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
