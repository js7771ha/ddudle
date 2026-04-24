import type { PublicBoardSummary } from '../../lib/api';
import { HomePageContent } from '../page';

export default async function HomeAliasPage() {
  return HomePageContent({
    buildBoardHref: (board: PublicBoardSummary) => `/board/${board.slug}`,
  });
}
