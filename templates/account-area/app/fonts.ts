import { preload } from "react-dom";

/**
 * The typeface of everything here, the same as in look.css. A browser asks for it at once, and not when it has
 * read the styles: else lines break anew as soon as it comes.
 */
const early = new URL(
  "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2",
  import.meta.url,
);

export function preloadFonts() {
  preload(early.href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
