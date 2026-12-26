import { preload } from "react-dom";

/**
 * The typefaces of the text and of the code in it, the same as in look.css. A browser asks for them at
 * once, and not when it has read the styles: else lines break anew on a phone as soon as they come.
 */
const early = [
  new URL("@fontsource/barlow/files/barlow-latin-400-normal.woff2", import.meta.url),
  new URL(
    "@fontsource/share-tech-mono/files/share-tech-mono-latin-400-normal.woff2",
    import.meta.url,
  ),
];

export function preloadFonts() {
  for (const { href } of early)
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
