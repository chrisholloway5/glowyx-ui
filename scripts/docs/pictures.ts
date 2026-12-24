/**
 * Takes the pictures of components, charts, effects, animated icons and templates that the docs site
 * shows in its lists, into apps/docs/public/pictures. Needs the built package (npm run build).
 *   node scripts/docs/pictures.ts                    those that are missing or out of date
 *   node scripts/docs/pictures.ts button dialog      these, whether they are out of date or not
 *     --shard 2/4       every fourth of them, for jobs that work side by side
 *     --out <folder>    puts them there instead, with a note of what was taken
 *     --minutes 12      begins no picture after that, so the rest waits for the next run
 *     --sheet all.png   also puts them on one sheet with their names, to look at
 *   node scripts/docs/pictures.ts --plan             how many jobs the work is worth: jobs=[1,2,3]
 *   node scripts/docs/pictures.ts --tidy             removes those of pieces that are gone
 * A piece opens with its first example. What opens over the page is opened first. Where that says too
 * little, the piece's entry has a word on it: `picture` in content/item.ts. A piece without a picture
 * is no mistake: the site shows an empty plate.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import { loadLibrary } from "../items/library.ts";
import {
  hashes,
  PICTURES,
  picturesOf,
  readMade,
  shareOf,
  tidy,
  toTake,
  writeMade,
} from "./pictures/shots.ts";

export {
  type Mode,
  modes,
  PICTURES,
  pictureFile,
  picturesOf,
  type Shot,
} from "./pictures/shots.ts";

/** A job takes a little over a minute to begin with, so few pictures aren't worth several. */
const jobsFor = (pieces: number) => Math.min(8, Math.ceil(pieces / 150));

interface Options {
  folder: string;
  minutes: number;
  note: string;
}

/** Takes the pictures of these pieces, some at a time. Gives a line for each that failed. */
async function take(
  items: readonly Item[],
  hash: (item: Item) => string,
  { folder, minutes, note }: Options,
): Promise<{ taken: string[]; failed: string[] }> {
  const [{ chromium }, { buildApp }, { takePiece, takeTemplate }] = await Promise.all([
    import("@playwright/test"),
    import("../../packages/ui/e2e/pieces/build.ts"),
    import("./pictures/take.ts"),
  ]);
  const began = performance.now();
  await buildApp();
  mkdirSync(folder, { recursive: true });
  // Smooth letters without coloured edges, which would show on another screen.
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  const queue = [...items];
  const [taken, failed]: [string[], string[]] = [[], []];
  const work = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      if (performance.now() - began > minutes * 60_000) return;
      try {
        const pictures = isDrawn(item)
          ? await takePiece(browser, item)
          : await takeTemplate(browser, item as Extract<Item, { kind: "block" }>, picturesOf(item));
        for (const [name, image] of pictures) writeFileSync(join(folder, name), image);
        taken.push(item.id);
      } catch (error) {
        const [line = ""] = String(error instanceof Error ? error.message : error).split("\n");
        failed.push(`${item.id}: ${line}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, work));
  await browser.close();
  const byId = new Map(items.map((item) => [item.id, item]));
  const now = taken.map((id) => [id, hash(byId.get(id) as Item)] as const);
  const before = note === "made.json" ? readMade(folder) : {};
  writeMade(folder, { ...before, ...Object.fromEntries(now) }, note);
  return { taken, failed };
}

async function main(): Promise<number> {
  const { positionals: ids, values } = parseArgs({
    allowPositionals: true,
    options: {
      shard: { type: "string", default: "1/1" },
      out: { type: "string" },
      minutes: { type: "string", default: "Infinity" },
      sheet: { type: "string" },
      plan: { type: "boolean", default: false },
      tidy: { type: "boolean", default: false },
    },
  });
  const library = await loadLibrary();
  const { items } = library;
  if (values.tidy) {
    console.log(`pictures: ${tidy(items)} removed`);
    return 0;
  }
  const hash = hashes(library);
  const unknown = ids.filter((id) => !items.some((item) => item.id === id && picturesOf(item)[0]));
  if (unknown.length > 0) {
    console.error(`No piece with a picture is called ${unknown.join(", ")}.`);
    return 1;
  }
  const all =
    ids.length > 0
      ? items.filter(({ id }) => ids.includes(id))
      : toTake(items, hash, readMade(PICTURES));
  if (values.plan) {
    console.log(
      `jobs=${JSON.stringify(Array.from({ length: jobsFor(all.length) }, (_, at) => at + 1))}`,
    );
    return 0;
  }
  const [part = 1, parts = 1] = values.shard.split("/").map(Number);
  const mine = shareOf(all, part, parts);
  const folder = values.out ? resolve(values.out) : PICTURES;
  const began = performance.now();
  const { taken, failed } =
    mine.length > 0
      ? await take(mine, hash, {
          folder,
          minutes: Number(values.minutes),
          note: values.out ? `made-${part}.json` : "made.json",
        })
      : { taken: [], failed: [] };
  const seconds = ((performance.now() - began) / 1000).toFixed(0);
  const left = mine.length - taken.length - failed.length;
  console.log(
    `pictures: ${taken.length} pieces in ${seconds} s${left > 0 ? `, ${left} left for the next run` : ""}`,
  );
  const { sayLittle, sheet } = await import("./pictures/look.ts");
  const drawn = items.filter(isDrawn).map(({ id }) => id);
  const little = await sayLittle(
    folder,
    taken.filter((id) => drawn.includes(id)),
    drawn,
  );
  // On GitHub a warning stands on the run's page, not only in its log.
  const warning = process.env.GITHUB_ACTIONS ? "::warning::" : "";
  for (const line of little) console.log(`${warning}says little: ${line}`);
  for (const line of failed) console.log(`${warning}no picture: ${line}`);
  if (values.sheet) {
    await sheet(
      folder,
      mine.filter(isDrawn).map(({ id }) => id),
      resolve(values.sheet),
    );
  }
  return failed.length > 0 ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) process.exit(await main());
