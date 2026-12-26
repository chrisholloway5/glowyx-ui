/**
 * Takes the pictures of the template Agency, an office for stairs that doesn't exist: card models in daylight, and
 * the people of the office as they stand in them.
 *   node scripts/media/agency-site/take.ts [name …]
 * By hand, not in CI, and on a computer with a graphics card, where all of them take most of an hour. `PASSES=20`
 * gives a quick and grainy one, and `PNG=<folder>` puts them there and leaves the template alone. Look at each before you commit it.
 *
 * They go to templates/agency-site/public/pictures/: beach.webp and the smaller beach-960.webp and beach-480.webp.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../items/load.ts";
import { draw } from "../restaurant/tracer.ts";
import { betweenRoofs } from "./between-roofs.ts";
import { cliff } from "./cliff.ts";
import { harbourSteps } from "./harbour-steps.ts";
import { houseStair } from "./house-stair.ts";
import { type Model, photograph, type View } from "./kit.ts";
import { ourLane } from "./our-lane.ts";
import { people, portrait } from "./people.ts";
import { readingStair } from "./reading-stair.ts";
import { schoolSlide } from "./school-slide.ts";
import { waterTower } from "./water-tower.ts";

const FOLDER = join(repo, "templates/agency-site/public/pictures");
/** The most that one may weigh, in bytes. */
const MOST = 170_000;

interface Picture {
  model: Model;
  view: View;
  size: readonly [number, number];
  /** How often each point is looked at: dark rooms need more. */
  passes?: number;
}

const FLAT = [1440, 1080] as const;
const TALL = [1080, 1440] as const;
/** The top of a page: as wide as the page, and cut on both sides on a phone. */
const WIDE = [1680, 720] as const;

const view = (from: View["from"], to: View["to"], lens: number): View => ({ from, to, lens });

const pictures: Readonly<Record<string, Picture>> = {
  lane: { model: ourLane, view: view([-6, 8.4, 20], [0.7, 4.3, 0], 0.36), size: FLAT },
  door: { model: ourLane, view: view([-1.6, 5.2, 8.6], [1.9, 3.9, 0.3], 0.34), size: FLAT },

  beach: { model: cliff, view: view([-7, 9.5, 25], [0.2, 4.6, -0.5], 0.31), size: FLAT },
  "beach-wide": { model: cliff, view: view([-7, 9.5, 25], [0.4, 4.9, 0], 0.27), size: WIDE },
  "beach-near": { model: cliff, view: view([0.5, 6.6, 12], [-1.6, 3.1, 1], 0.32), size: FLAT },

  reading: { model: readingStair, view: view([-5.5, 7.5, 13], [3.1, 2, -0.4], 0.37), size: FLAT },
  "reading-wide": {
    model: readingStair,
    view: view([-3.6, 5, 11], [3.6, 2.1, -0.6], 0.262),
    size: WIDE,
  },
  "reading-near": {
    model: readingStair,
    view: view([0.6, 3.6, 6.4], [3.1, 1.75, -0.9], 0.36),
    size: FLAT,
  },

  slide: { model: schoolSlide, view: view([-5, 7.2, 14.5], [2.9, 2, 0.6], 0.36), size: FLAT },
  "slide-wide": {
    model: schoolSlide,
    view: view([-3.6, 5.6, 14], [2.9, 2.2, 0.6], 0.245),
    size: WIDE,
  },
  "slide-near": {
    model: schoolSlide,
    view: view([-0.6, 4.6, 8.6], [2.9, 1.9, 1.4], 0.36),
    size: FLAT,
  },

  tower: { model: waterTower, view: view([-7, 8, 26], [0, 8.1, 0], 0.39), size: TALL },
  "tower-wide": { model: waterTower, view: view([-6, 11, 18], [0.4, 7.4, 0], 0.27), size: WIDE },
  "tower-near": { model: waterTower, view: view([-4, 10.2, 8.5], [0, 7.6, 0], 0.42), size: FLAT },

  roofs: {
    model: betweenRoofs,
    view: view([-7, 11.5, 16], [-0.5, 4.4, 0], 0.45),
    size: [1200, 1200],
  },
  "roofs-wide": {
    model: betweenRoofs,
    view: view([-6, 9.6, 13], [-0.3, 5.9, 0], 0.24),
    size: WIDE,
  },
  "roofs-near": {
    model: betweenRoofs,
    view: view([-3.4, 8.5, 6.2], [0.1, 6.35, -0.1], 0.36),
    size: FLAT,
  },

  house: {
    model: houseStair,
    view: view([-3.5, 5.4, 20], [0.9, 4.7, 0], 0.33),
    size: TALL,
    passes: 420,
  },
  "house-wide": {
    model: houseStair,
    view: view([-2.4, 3.6, 13], [0.9, 2.65, 0], 0.235),
    size: WIDE,
    passes: 420,
  },
  "house-near": {
    model: houseStair,
    view: view([-1.2, 2.6, 9.5], [1.6, 1.75, -0.2], 0.27),
    size: FLAT,
    passes: 420,
  },

  harbour: { model: harbourSteps, view: view([-8.5, 8.6, 17], [-0.3, 2.1, 0], 0.35), size: FLAT },
  "harbour-wide": {
    model: harbourSteps,
    view: view([-7.4, 7, 15], [-0.2, 2.6, 0.4], 0.275),
    size: WIDE,
  },
  "harbour-near": {
    model: harbourSteps,
    view: view([-5.6, 4.8, 8.4], [-1.1, 1.75, 0.9], 0.36),
    size: FLAT,
  },

  ...Object.fromEntries(
    Object.entries(people).map(([name, model]) => [
      `person-${name}`,
      { model, view: portrait, size: [800, 1000] },
    ]),
  ),
};

const wanted = process.argv.slice(2);
const names = Object.keys(pictures).filter((name) => wanted.length === 0 || wanted.includes(name));
if (names.length === 0) throw new Error(`name one of these: ${Object.keys(pictures).join(", ")}`);
mkdirSync(process.env.PNG ?? FOLDER, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist"],
});
try {
  for (const name of names) {
    const { model, view, size, passes = 220 } = pictures[name] as Picture;
    const [width, height] = size;
    const drawn = await draw(
      browser,
      photograph(model, view, width, height),
      "light",
      Number(process.env.PASSES ?? passes),
    );
    if (process.env.PNG) {
      writeFileSync(join(process.env.PNG, `${name}.png`), drawn);
      continue;
    }
    for (const each of [width, 960, 480].filter((one) => one <= width)) {
      const file = each === width ? `${name}.webp` : `${name}-${each}.webp`;
      // What is left of the grain goes, and the edges stay.
      const data = await sharp(drawn)
        .median(3)
        .resize({ width: each })
        .webp({ quality: 80, effort: 6, smartSubsample: true })
        .toBuffer();
      if (data.length > MOST) throw new Error(`${file} would be ${data.length} bytes`);
      writeFileSync(join(FOLDER, file), data);
      if (each === width) console.log(`${file}: ${width} × ${height}, ${data.length} bytes`);
    }
  }
} finally {
  await browser.close();
}
