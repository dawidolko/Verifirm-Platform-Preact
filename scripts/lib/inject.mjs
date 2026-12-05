/*
 * Safe HTML injection for the post-build step. String.replace with a string
 * replacement expands $&, $', $` and $1 inside the inserted text, so a company
 * name or any other generated text that holds those sequences could splice
 * other parts of the page into it. This helper passes a function instead,
 * which inserts the text exactly as given.
 */

export const replaceOnce = (html, marker, content) => html.replace(marker, () => content);
