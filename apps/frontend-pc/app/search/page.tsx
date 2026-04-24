import Link from 'next/link';
import { fetchJson } from '../../lib/api';
import { AdSlot } from '../../components/ad-slot';

export const dynamic = 'force-dynamic';

type SearchPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

type SearchResult = {
  id: string;
  title: string;
  contentMarkdown: string;
  createdAt: string;
  authorName: string;
  board: {
    slug: string;
    name: string;
  };
};

type SearchResponse = {
  items: SearchResult[];
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const queryValue = resolvedSearchParams?.q;
  const query = (Array.isArray(queryValue) ? queryValue[0] : queryValue)?.trim() ?? '';
  const response = query
    ? await fetchJson<SearchResponse>(`/search?q=${encodeURIComponent(query)}`)
    : { items: [] };

  return (
    <main>
      <h1>통합 검색</h1>
      <form action="/search" style={{ marginBottom: '2rem', display: 'flex', gap: '0.5rem' }}>
        <input 
          defaultValue={query} 
          name="q" 
          placeholder="제목, 본문, 작성자 검색" 
          style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border)' }}
        />
        <button type="submit" style={{ padding: '0.5rem 1rem', borderRadius: '4px', backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)', border: 'none', cursor: 'pointer' }}>검색</button>
      </form>
      
      <AdSlot enabled={true} slotId="search-top" />

      {!query ? <p style={{ color: 'var(--muted-foreground)' }}>제목, 본문, 작성자 닉네임으로 공개 게시글을 찾을 수 있습니다.</p> : null}
      {query ? <p>“<strong>{query}</strong>” 검색 결과 {response.items.length}건</p> : null}
      {query && response.items.length === 0 ? <p>검색 결과가 없습니다.</p> : null}
      
      <ul className="post-list">
        {response.items.map((item) => (
          <li key={item.id} className="post-item">
            <article>
              <div style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', marginBottom: '0.25rem' }}>
                <Link href={`/boards/${item.board.slug}`}>{item.board.name}</Link>
              </div>
              <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem' }}>
                <Link href={`/posts/${item.id}`}>{item.title}</Link>
              </h2>
              <div style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', marginBottom: '0.5rem' }}>
                {item.authorName} | <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString()}</time>
              </div>
              <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--foreground)' }}>
                {truncateMarkdown(item.contentMarkdown)}
              </p>
            </article>
          </li>
        ))}
      </ul>

      <AdSlot enabled={true} slotId="search-bottom" />
    </main>
  );
}

function truncateMarkdown(markdown: string) {
  const normalized = markdown.replace(/\s+/g, ' ').trim();
  return normalized.length <= 140 ? normalized : `${normalized.slice(0, 137)}...`;
}
