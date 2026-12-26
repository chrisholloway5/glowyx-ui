/**
 * Draws the pictures of the template Restaurant, a house that doesn't exist:
 * `node scripts/media/restaurant/take.ts`, or with the names of single ones, `table`. By hand, not in CI, and on a
 * computer with a graphics card, where it takes a few minutes. Look at each before you commit it.
 *
 * The scenes stand in the files beside this one, and tracer.ts follows the light through them. Each is drawn by
 * night and by day, and goes to templates/restaurant/public/pictures/ whole and as a part for phones:
 * table-dark.webp, table-light.webp, table-phone-dark.webp, table-phone-light.webp.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../items/load.ts";
import { house } from "./house.ts";
import { laid } from "./laid.ts";
import { table } from "./table.ts";
import { draw } from "./tracer.ts";

const FOLDER = join(repo, "templates/restaurant/public/pictures");

/** How wide each file is, and which part of the scene a phone shows: from the left, and how wide. */
const pictures = {
  table: { scene: table, width: 1920, phone: { left: 774, width: 900 } },
  laid: { scene: laid, width: 1600, phone: { left: 720, width: 960 } },
  house: { scene: house, width: 1600, phone: { left: 465, width: 1000 } },
};
const PHONE = 780;
/** The most that one may weigh, in bytes. */
const MOST = 160_000;

const wanted = process.argv.slice(2);
const names = (Object.keys(pictures) as (keyof typeof pictures)[]).filter(
  (name) => wanted.length === 0 || wanted.includes(name),
);
if (names.length === 0) throw new Error(`name one of these: ${Object.keys(pictures).join(", ")}`);
mkdirSync(FOLDER, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist"],
});
try {
  for (const name of names) {
    const { scene, width, phone } = pictures[name];
    for (const mode of ["dark", "light"] as const) {
      const drawn = await draw(browser, scene, mode);
      const part = { ...phone, top: 0, height: scene.height };
      for (const [file, picture] of [
        [`${name}-${mode}.webp`, sharp(drawn).resize({ width })],
        [`${name}-phone-${mode}.webp`, sharp(drawn).extract(part).resize({ width: PHONE })],
      ] as const) {
        const { data, info } = await picture
          .webp({ quality: 82, effort: 6, smartSubsample: true })
          .toBuffer({ resolveWithObject: true });
        if (data.length > MOST) throw new Error(`${file} would be ${data.length} bytes`);
        writeFileSync(join(FOLDER, file), data);
        console.log(`${file}: ${info.width} × ${info.height}, ${data.length} bytes`);
      }
    }
  }
} finally {
  await browser.close();
}
