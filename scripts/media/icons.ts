/**
 * Draws the site's icon as pictures, for browsers that show no SVG there and for a phone's home
 * screen: `node scripts/media/icons.ts`. Both come from apps/docs/src/app/icon.svg, and a test draws
 * them again. Next.js links all three.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const app = join(import.meta.dirname, "..", "..", "apps", "docs", "src", "app");
/** The width of the drawing, and the dots per inch at which it is drawn one to one. */
const DRAWN = 32;
const DPI = 72;

/** The icon as a PNG of this width. A `square` one has no round corners: a phone cuts its own. */
export function drawIcon(size: number, square = false): Promise<Buffer> {
  const svg = readFileSync(join(app, "icon.svg"), "utf8");
  return sharp(Buffer.from(square ? svg.replace(/ rx="[^"]*"/, "") : svg), {
    density: (DPI * size) / DRAWN,
  })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** The pictures by their names in the site's folder: Next.js knows them by these. */
export const icons = {
  "icon1.png": () => drawIcon(96),
  "apple-icon.png": () => drawIcon(180, true),
} as const;

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  for (const [name, draw] of Object.entries(icons)) writeFileSync(join(app, name), await draw());
}
