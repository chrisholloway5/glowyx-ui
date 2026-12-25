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
