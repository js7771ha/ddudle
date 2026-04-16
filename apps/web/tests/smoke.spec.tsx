import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import RootLayout, { metadata } from '../app/layout';
import HomePage from '../app/page';

describe('web workspace', () => {
  it('renders the real app shell with the home page content', () => {
    const html = renderToStaticMarkup(
      createElement(RootLayout, undefined, createElement(HomePage)),
    );

    expect(metadata.title).toBe('ddudle community');
    expect(html).toContain('lang="ko"');
    expect(html).toContain('ddudle community platform');
    expect(html).toContain('Workspace bootstrap complete for the public web shell.');
  });
});
