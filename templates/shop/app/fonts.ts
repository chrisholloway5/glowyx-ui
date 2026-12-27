import { preload } from "react-dom";

/**
 * The typefaces of the titles and of the text, the same as in look.css. A browser asks for them at once,
 * and not when it has read the styles: else lines break anew on a phone as soon as they come.
 */
const early = [
  new URL("@fontsource/zilla-slab/files/zilla-slab-latin-700-normal.woff2", import.meta.url),
  new URL(
    "@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2",
    import.meta.url,
  ),
];

export function preloadFonts() {
  for (const { href } of early)
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
