/** Counts what differs between a picture of the kit and one of the real page, and shows it. */
import type { Browser } from "@playwright/test";
import sharp from "sharp";
import { fontFiles } from "./fonts.ts";
import type { Rect } from "./page/read.ts";

/** A pixel differs when one of its colours is off by more than this, of 255. */
const STEP = 32;
/** What is hardly off is shown paler, from here on. */
const FAINT = 6;

export interface Difference {
  /** The share of pixels that differ, from 0 to 1. */
  share: number;
  /** How far all pixels are apart on average, from 0 to 1. */
  mean: number;
}

/** A PNG each of the real thing, of the kit's, and of the pixels where they differ. */
export type Three = readonly [real: Buffer, kit: Buffer, off: Buffer];

/** Compares the same part of two pictures. The rectangle is in their pixels. */
export async function compare(
  real: Buffer,
  kit: Buffer,
  [x, y, width, height]: Rect,
): Promise<Difference & { pictures: Three }> {
  const { width: wide = 0, height: high = 0 } = await sharp(real).metadata();
  const left = Math.min(wide - 1, Math.max(0, Math.floor(x)));
  const top = Math.min(high - 1, Math.max(0, Math.floor(y)));
  const region = {
    ...{ left, top },
    width: Math.max(1, Math.min(wide - left, Math.ceil(width))),
    height: Math.max(1, Math.min(high - top, Math.ceil(height))),
  };
  const part = (picture: Buffer) => sharp(picture).extract(region).removeAlpha();
  const [a, b] = await Promise.all([real, kit].map((picture) => part(picture).raw().toBuffer()));
  if (!a || !b) throw new Error("two pictures are needed");
  const pixels = region.width * region.height;
  const marks = Buffer.alloc(pixels * 3, 255);
  let [off, sum] = [0, 0];
  for (let at = 0; at < pixels; at++) {
    let most = 0;
    for (let colour = 0; colour < 3; colour++) {
      const apart = Math.abs((a[at * 3 + colour] ?? 0) - (b[at * 3 + colour] ?? 0));
      most = Math.max(most, apart);
      sum += apart;
    }
    if (most > STEP) {
      off += 1;
      marks.set([220, 0, 60], at * 3);
    } else if (most > FAINT) marks.set([255 - most * 4, 255 - most * 4, 255], at * 3);
  }
  const raw = { width: region.width, height: region.height, channels: 3 as const };
  const pictures = await Promise.all([
    part(real).png().toBuffer(),
    part(kit).png().toBuffer(),
    sharp(marks, { raw }).png().toBuffer(),
  ]);
  return { share: off / pixels, mean: sum / (pixels * 3 * 255), pictures };
}

/** Takes a picture of some HTML in the kit's fonts, as large as the window. */
export async function shoot(
  browser: Browser,
  html: string,
  { width, height, scale }: { width: number; height: number; scale: number },
  background: string,
): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  try {
    await page.setContent(
      `<!doctype html><meta charset="utf-8"><style>${await fontFiles()}
html,body{margin:0;background:${background}}body{font-family:Inter;-webkit-font-smoothing:antialiased}</style>${html}`,
    );
    await page.evaluate(() => document.fonts.ready);
    return await page.screenshot();
  } finally {
    await page.close();
  }
}

/** Rows of three pictures under one another: the real one, the kit's, and what differs. */
export async function sheet(rows: readonly Three[], widest = 1800): Promise<Buffer> {
  const GAP = 16;
  const sizes = await Promise.all(
    rows.map(async ([first]) => {
      const { width = 1, height = 1 } = await sharp(first).metadata();
      return { width, height };
    }),
  );
  const column = Math.min(Math.max(...sizes.map(({ width }) => width)), Math.floor(widest / 3));
  const placed: { input: Buffer; left: number; top: number }[] = [];
  let top = GAP;
  for (const [at, row] of rows.entries()) {
    const { width, height } = sizes[at] ?? { width: 1, height: 1 };
    const less = Math.min(1, column / width);
    const shown = {
      width: Math.round(width * less),
      height: Math.max(1, Math.round(height * less)),
    };
    for (const [place, picture] of row.entries())
      placed.push({
        input: await sharp(picture).resize(shown).png().toBuffer(),
        left: GAP + place * (column + GAP),
        top,
      });
    top += shown.height + GAP;
  }
  return sharp({
    create: { width: 3 * (column + GAP) + GAP, height: top, channels: 3, background: "#8a8a8a" },
  })
    .composite(placed)
    .png()
    .toBuffer();
}
