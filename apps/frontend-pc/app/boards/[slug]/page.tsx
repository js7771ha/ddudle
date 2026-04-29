import {
  renderBoardPage as renderCanonicalBoardPage,
} from '../../[...boardPath]/page';

export const dynamic = 'force-dynamic';

type BoardPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function BoardPage({ params }: BoardPageProps) {
  const { slug } = await params;

  return renderBoardPage({ slug });
}

type BoardPageContentOptions = {
  slug: string;
  homeHref?: string;
  buildPostHref?: Parameters<typeof renderCanonicalBoardPage>[0]['buildPostHref'];
};

export async function renderBoardPage({
  slug,
  homeHref = '/',
  buildPostHref,
}: BoardPageContentOptions) {
  return renderCanonicalBoardPage({
    boardPath: [slug],
    homeHref,
    buildPostHref,
  });
}
