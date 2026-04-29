import { buildPcPostSeo } from '../../../lib/seo/build-post-seo';
import { renderPathPostPage } from '../../_path-post-page';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;

  return buildPcPostSeo(postId, '게시글');
}

export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;

  return renderPostPage({ postId });
}

type PostPageContentOptions = {
  postId: string;
  buildBoardHref?: Parameters<typeof renderPathPostPage>[0]['buildBoardHref'];
};

export async function renderPostPage({
  postId,
  buildBoardHref,
}: PostPageContentOptions) {
  return renderPathPostPage({
    postId,
    buildBoardHref,
  });
}
