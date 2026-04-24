import type { Metadata } from 'next';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function buildPcPostSeo(postId: string, title: string): Metadata {
  const pcUrl = `${SITE_DOMAINS.pc}/post/${postId}`;
  const mobileUrl = `${SITE_DOMAINS.mobile}/post/${postId}`;

  return {
    title,
    alternates: {
      canonical: pcUrl,
      media: {
        'only screen and (max-width: 768px)': mobileUrl,
      },
    },
  };
}
