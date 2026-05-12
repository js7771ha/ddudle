import type { PublicBoardPostSummary } from '../../../lib/api';
import { renderBoardPage } from '../../[...boardPath]/page';

export default async function BoardAliasPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawPage = Array.isArray(resolvedSearchParams?.page) ? resolvedSearchParams?.page[0] : resolvedSearchParams?.page;
  const page = Number.isInteger(Number(rawPage)) && Number(rawPage) > 0 ? Number(rawPage) : 1;

  return renderBoardPage({
    boardPath: [id],
    homeHref: '/home',
    buildPostHref: (post: PublicBoardPostSummary) => `/post/${post.id}`,
    buildBoardPageHref: (pathSlug, page) => (page > 1 ? `/board/${pathSlug}?page=${page}` : `/board/${pathSlug}`),
    page,
  });
}
