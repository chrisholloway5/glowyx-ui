import { preload } from "react-dom";

/**
 * The typefaces of the text and of its figures, the same as in look.css. A browser asks for them at once,
 * and not when it has read the styles: else words and columns move when they come.
 */
const early = [
  new URL(
    "@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2",
    import.meta.url,
  ),
  new URL("@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2", import.meta.url),
];

export function preloadFonts() {
  for (const { href } of early)
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
