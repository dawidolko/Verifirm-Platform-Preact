/*
 * Tests for the post-build HTML injection: text that holds $&, $', $` or $1 is
 * inserted literally and never splices other parts of the page into it.
 */
import { describe, expect, it } from 'vitest';
import { replaceOnce } from '../scripts/lib/inject.mjs';

describe('replaceOnce', () => {
  it('inserts replacement patterns literally', () => {
    const page = '<html lang="pl"><head><!--head--></head><body><!--app--></body></html>';
    const data = "PRZYKŁAD $' SA and $& and $` and $1";
    const html = replaceOnce(page, '<!--app-->', `<p>${data}</p>`);
    expect(html).toBe(`<html lang="pl"><head><!--head--></head><body><p>${data}</p></body></html>`);
    expect(html.match(/<html/g)).toHaveLength(1);
  });
});
