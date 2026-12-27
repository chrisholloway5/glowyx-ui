import { preload } from "react-dom";

/**
 * The typefaces of the titles and of the text, the same as in look.css. A browser asks for them at once,
 * and not when it has read the styles: else lines break anew as soon as they come, above all where the
 * device has nothing as narrow as the serif to stand in for it.
 */
const early = [
  new URL(
    "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
    import.meta.url,
  ),
  new URL(
    "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2",
    import.meta.url,
  ),
];

export function preloadFonts() {
  for (const { href } of early)
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
