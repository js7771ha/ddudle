const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'em',
  'u',
  's',
  'blockquote',
  'code',
  'pre',
  'h1',
  'h2',
  'ul',
  'ol',
  'li',
  'a',
  'img',
]);

export function sanitizeRichTextHtml(input: string) {
  const withoutUnsafeBlocks = input
    .replace(/<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/\s(on\w+|style|class|id|data-[\w-]+)\s*=\s*(".*?"|'.*?'|[^\s>]+)/gi, '');

  return withoutUnsafeBlocks.replace(/<\/?([a-z0-9-]+)([^>]*)>/gi, (match, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();

    if (!ALLOWED_TAGS.has(tag)) {
      return '';
    }

    if (match.startsWith('</')) {
      return `</${tag}>`;
    }

    if (tag === 'a') {
      const hrefMatch = rawAttrs.match(/\shref=(["'])(.*?)\1/i);
      const href = normalizeHref(hrefMatch?.[2]);
      return href ? `<a href="${escapeHtmlAttribute(href)}">` : '<a>';
    }

    if (tag === 'img') {
      const srcMatch = rawAttrs.match(/\ssrc=(["'])(.*?)\1/i);
      const altMatch = rawAttrs.match(/\salt=(["'])(.*?)\1/i);
      const src = normalizeImageSrc(srcMatch?.[2]);
      const alt = altMatch?.[2]?.trim();

      if (!src) {
        return '';
      }

      const altAttr = alt ? ` alt="${escapeHtmlAttribute(alt)}"` : '';
      return `<img src="${escapeHtmlAttribute(src)}"${altAttr}>`;
    }

    return `<${tag}>`;
  });
}

export function hasMeaningfulRichText(html: string) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, '')
    .length > 0;
}

function normalizeHref(href: string | undefined) {
  if (!href) {
    return null;
  }

  const trimmed = href.trim();

  if (/^(https?:|mailto:|tel:|\/)/i.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function normalizeImageSrc(src: string | undefined) {
  if (!src) {
    return null;
  }

  const trimmed = src.trim();

  if (/^\/uploads\/[\w\-./%]+$/i.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
