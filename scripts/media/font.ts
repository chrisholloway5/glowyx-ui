/** The site's own font, for pages that are drawn outside the site: pictures of it and share images. */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const file = join(import.meta.dirname, "..", "..", "apps", "docs", "src", "fonts", "archivo.woff2");

/** Its `@font-face`, with the file inside, under the name Archivo. */
export const fontFace = () =>
  `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${readFileSync(file).toString("base64")}) format("woff2")}`;
