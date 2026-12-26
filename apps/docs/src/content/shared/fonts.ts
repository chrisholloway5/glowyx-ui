/** For a font of one weight on headings, which most apps set in bold. */
export const oneWeight = {
  id: "one-weight",
  title: "One weight",
  text: "This font has no bold. Where a heading asks for it, the browser thickens the letters itself, which looks smudged. Set headings to the normal weight, with this or with the class `font-normal`.",
  code: "h1,\nh2,\nh3,\nh4,\nh5,\nh6 {\n  font-weight: 400;\n}",
  lang: "css",
} as const;

/** For a font of one weight in a page's text, in code or in one language. */
export const noBold = {
  id: "one-weight",
  title: "One weight",
  text: "This font has no bold. Where a heading or a strong word asks for it, the browser thickens the letters itself, which looks smudged. This keeps them as they were drawn.",
  code: ":root {\n  font-synthesis-weight: none;\n}",
  lang: "css",
} as const;

/** For a font that draws blocks in place of letters. */
export const stillThere = {
  id: "still-there",
  title: "The words are still there",
  text: "This font changes only how a text looks. The words stay in the page, where anyone can copy them, search for them or have them read out. Take out what a reader must not know before it reaches the browser. Where the blocks only fill a space, hide them from screen readers with `aria-hidden`.",
  code: '<h2 aria-hidden="true">Words of about the right length</h2>',
} as const;
