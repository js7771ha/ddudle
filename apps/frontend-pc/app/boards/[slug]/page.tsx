import {
  renderBoardPage as renderCanonicalBoardPage,
} from '../../[...boardPath]/page';

export const dynamic = 'force-dynamic';

type BoardPageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BoardPage({ params, searchParams }: BoardPageProps) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawPage = Array.isArray(resolvedSearchParams?.page) ? resolvedSearchParams?.page[0] : resolvedSearchParams?.page;
  const page = Number.isInteger(Number(rawPage)) && Number(rawPage) > 0 ? Number(rawPage) : 1;

  return renderBoardPage({ slug, page });
}

type BoardPageContentOptions = {
  slug: string;
  homeHref?: string;
  buildPostHref?: Parameters<typeof renderCanonicalBoardPage>[0]['buildPostHref'];
  page?: number;
};

export async function renderBoardPage({
  slug,
  homeHref = '/',
  buildPostHref,
  page = 1,
}: BoardPageContentOptions) {
  return renderCanonicalBoardPage({
    boardPath: [slug],
    homeHref,
    buildPostHref,
    page,
  });
}
