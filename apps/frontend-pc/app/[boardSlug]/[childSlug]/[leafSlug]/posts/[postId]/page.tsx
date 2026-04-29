import { generatePathPostMetadata, renderPathPostPage } from '../../../../../_path-post-page';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ boardSlug: string; childSlug: string; leafSlug: string; postId: string }>;
}) {
  const { postId } = await params;

  return generatePathPostMetadata(postId);
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ boardSlug: string; childSlug: string; leafSlug: string; postId: string }>;
}) {
  const { postId } = await params;

  return renderPathPostPage({ postId });
}
