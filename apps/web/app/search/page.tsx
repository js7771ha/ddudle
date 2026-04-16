import Link from 'next/link';
import { fetchJson } from '../../lib/api';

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
      <h1>검색</h1>
      <form action="/search">
        <label>
          검색어
          <input defaultValue={query} name="q" placeholder="제목, 본문, 작성자 검색" />
        </label>
        <button type="submit">검색</button>
      </form>
      {!query ? <p>제목, 본문, 작성자 닉네임으로 공개 게시글을 찾을 수 있습니다.</p> : null}
      {query ? <p>“{query}” 검색 결과 {response.items.length}건</p> : null}
      {query && response.items.length === 0 ? <p>검색 결과가 없습니다.</p> : null}
      <ul>
        {response.items.map((item) => (
          <li key={item.id}>
            <article>
              <h2>
                <Link href={`/posts/${item.id}`}>{item.title}</Link>
              </h2>
              <p>
                <Link href={`/boards/${item.board.slug}`}>{item.board.name}</Link>
              </p>
              <p>{item.authorName}</p>
              <time dateTime={item.createdAt}>{item.createdAt}</time>
              <pre>{truncateMarkdown(item.contentMarkdown)}</pre>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}

function truncateMarkdown(markdown: string) {
  const normalized = markdown.replace(/\s+/g, ' ').trim();
  return normalized.length <= 140 ? normalized : `${normalized.slice(0, 137)}...`;
}
