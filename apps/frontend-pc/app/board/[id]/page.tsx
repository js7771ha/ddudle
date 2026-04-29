import type { PublicBoardPostSummary } from '../../../lib/api';
import { renderBoardPage } from '../../[...boardPath]/page';

export default async function BoardAliasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return renderBoardPage({
    boardPath: [id],
    homeHref: '/home',
    buildPostHref: (post: PublicBoardPostSummary) => `/post/${post.id}`,
  });
}
