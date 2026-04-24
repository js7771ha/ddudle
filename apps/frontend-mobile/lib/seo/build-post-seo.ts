import type { Metadata } from 'next';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function buildMobilePostSeo(postId: string, title: string): Metadata {
  const pcUrl = `${SITE_DOMAINS.pc}/post/${postId}`;

  return {
    title,
    alternates: {
      canonical: pcUrl,
    },
  };
}
