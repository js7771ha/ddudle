import { buildPcPostSeo } from '../../../lib/seo/build-post-seo';
import type { PublicPostPageResponse } from '../../../lib/api';
import { renderPathPostPage } from '../../_path-post-page';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return buildPcPostSeo(id, '게시글');
}

export default async function PostAliasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return renderPathPostPage({
    postId: id,
    buildBoardHref: (board: PublicPostPageResponse['post']['board']) => `/board/${board.slug}`,
  });
}
