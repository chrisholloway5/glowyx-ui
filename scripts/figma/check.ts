/**
 * Holds the kit against the library. The plugin itself draws the kit in the stand-in for Figma, and each
 * component's picture is laid beside one of the real page, by day and by night.
 *   node scripts/figma/check.ts                   a few variants of every component, and whether the
 *                                                 whole kit fits into a file on Figma's free plan
 *   node scripts/figma/check.ts button dialog     every variant of these
 *     --most 12         at most so many variants of each
 *     --layers 1000     as for run.ts: how many layers of a component set go into the kit
 *     --out <folder>    puts the numbers and a sheet for each component there: the real one, the kit's,
 *                       and in red what differs
 *     --built           takes the page of the pieces as it was built last
 * It says how close the kit's data and the plugin come. How Figma itself draws letters it can't say.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Browser, Page } from "@playwright/test";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import type { Kit, KitPart } from "../../apps/figma/src/kit.ts";
import { makeKit } from "../../apps/figma/src/make.ts";
import { byMark, markOf } from "../../apps/figma/src/marks.ts";
import { nameOf } from "../../apps/figma/src/sets.ts";
import { workThrough } from "../docs/pictures/queue.ts";
import { loadItems } from "../items/load.ts";
import { compare, type Difference, sheet, shoot, type Three } from "./compare.ts";
import { LAYERS, sourceOf } from "./gather.ts";
import { openUp, viewOf } from "./looks.ts";
import { type Mode, openPage } from "./open.ts";
import type { Rect } from "./page/read.ts";
import { recipeFor } from "./recipes.ts";
import { makeKitData } from "./run.ts";
import { type Document, type Plan, plans } from "./stand-in/document.ts";
import { makeStandIn } from "./stand-in/figma.ts";
import { StandInComponentSet, type StandInNode, StandInSection } from "./stand-in/nodes.ts";
import { Picture } from "./stand-in/picture.ts";
import { Holder, states } from "./states.ts";
import { type Kept, readKept } from "./store.ts";
import { Ruler } from "./try.ts";

const SCALE = 2;
/** What is compared around a component, for rings and the near part of a shadow. */
const ROUND = 6;
/** The most of a page in one picture, in CSS pixels. */
const TALL = 4000;
const modes = ["light", "dark"] as const satisfies readonly Mode[];

/** Every variant the plugin made, by its set and its name. */
function drawnIn(file: Document): Map<string, StandInNode> {
  const found = new Map<string, StandInNode>();
  const look = (nodes: readonly StandInNode[]) => {
    for (const node of nodes) {
      const [, set] = /^set:(.*)$/.exec(markOf(node)) ?? [];
      if (set !== undefined) {
        if (node instanceof StandInComponentSet)
          for (const [mark, child] of byMark(node.children))
            found.set(`${set}|${mark.replace(/^variant:/, "")}`, child as StandInNode);
        else found.set(`${set}|`, node);
      } else if (node instanceof StandInSection) look(node.children);
    }
  };
  for (const page of file.pages) look(page.children);
  return found;
}

/** Draws the kit as the plugin does it. `again` runs the plugin a second time in the same file. */
async function drawKit(kit: Kit, plan: Plan = plans.professional) {
  const ruler = new Ruler();
  for (const { component } of Object.values(kit.parts))
    for (const { variants } of component.sets) for (const { node } of variants) ruler.note(node);
  const { figma, document: file } = makeStandIn({ measure: ruler.measure, plan });
  const run = () => makeKit(figma, sourceOf(kit), { icons: true, components: "all" });
  return { file, notes: (await run()).notes, again: run };
}

/** Figma's canvas ends about 65,000 pixels from its middle, on each side. */
const CANVAS = 65_000;

/** Looks at what only shows with the whole kit in a file: that there is room for it, and that it is found again. */
async function checkWhole(kit: Kit): Promise<string[]> {
  const { file, again } = await drawKit(kit, plans.starter);
  const layers = (nodes: readonly StandInNode[]): number =>
    nodes.reduce(
      (sum, node) => sum + 1 + ("children" in node ? layers(node.children as StandInNode[]) : 0),
      0,
    );
  const count = file.pages.reduce((sum, { children }) => sum + layers(children), 0);
  const { drawn } = await again();
  const beyond = file.pages.filter(({ children }) =>
    children.some(({ x, y, width, height }) =>
      [x, y, x + width, y + height].some((side) => Math.abs(side) > CANVAS),
    ),
  );
  console.log(
    `On the free plan the file has ${file.pages.length} pages and ${count} layers. A second run draws ${drawn} again.`,
  );
  return [
    ...(drawn > 0 ? [`A second run drew ${drawn} variants again`] : []),
    ...beyond.map(({ name }) => `The page "${name}" is larger than Figma's canvas`),
  ];
}

interface Shown extends Difference {
  variant: string;
  mode: Mode;
  pictures: Three;
}

/** Some of a list, spread evenly, with the first among them. */
const some = <T>(list: readonly T[], most: number): T[] =>
  list.length <= most
    ? [...list]
    : Array.from({ length: most }, (_, at) => list[Math.floor((at * list.length) / most)] as T);

/** Hides the page behind what is opened over it, which may be a part of the page itself. */
const alone = (opened: string) => `main{visibility:hidden!important}
${opened}{visibility:visible!important}
[data-slot$="overlay"],[data-slot$="backdrop"]{display:none!important}`;

/** Hides what variants that are open have over the others. It isn't part of them in the kit either. */
const CLOSED = "body>*:not(:has(main)):not(main){visibility:hidden!important}";

async function checkPage(
  page: Page,
  browser: Browser,
  spots: readonly { name: string; box: Rect; node: StandInNode }[],
  file: Document,
): Promise<Shown[]> {
  const { width = 0 } = page.viewportSize() ?? {};
  const shown: Shown[] = [];
  const sorted = [...spots].sort((a, b) => a.box[1] - b.box[1]);
  while (sorted.length > 0) {
    const from = Math.max(0, Math.floor((sorted[0]?.box[1] ?? 0) - 2 * ROUND));
    const next = sorted.findIndex(({ box }) => box[1] + box[3] + 2 * ROUND > from + TALL);
    const now = sorted.splice(0, next === -1 ? sorted.length : Math.max(1, next));
    const end = Math.max(...now.map(({ box }) => box[1] + box[3])) + 2 * ROUND;
    const height = Math.ceil(end - from);
    for (const mode of modes) {
      await page.evaluate((mode) => window.probes.setMode(mode === "dark" ? "dark" : ""), mode);
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const real = await page.screenshot({
        fullPage: true,
        clip: { x: 0, y: from, width, height },
      });
      const picture = new Picture(file, mode === "dark" ? "Dark" : "Light");
      const html = now.map(({ node, box: [x, y] }) => picture.draw(node, [x, y - from])).join("");
      const kit = await shoot(browser, html, { width, height, scale: SCALE }, background);
      for (const { name, box } of now) {
        const [x, y, w, h] = box;
        const around = [x - ROUND, y - from - ROUND, w + 2 * ROUND, h + 2 * ROUND];
        const rect = around.map((each) => each * SCALE) as unknown as Rect;
        shown.push({ variant: name, mode, ...(await compare(real, kit, rect)) });
      }
    }
  }
  return shown;
}

/** The variants that found room in the kit, and where on the page they are. */
function spotsIn({ component }: KitPart, { spots }: Kept): Kept["spots"] {
  const names = component.sets.flatMap(({ id, variants }) =>
    variants.map(({ values }) => `${id}|${nameOf(values)}`),
  );
  const all = new Set(names);
  return spots.filter(({ set, values }) => all.has(`${set}|${nameOf(values)}`));
}

async function checkPiece(
  browser: Browser,
  item: DrawnItem,
  all: Kept["spots"],
  file: Document,
  most: number,
): Promise<Shown[]> {
  const drawn = drawnIn(file);
  const shown: Shown[] = [];
  const wanted = some(all, most);
  for (const { id: set, pages } of recipeFor(item).takes) {
    for (const { show, open, within, select } of pages) {
      const spots = wanted
        .filter((spot) => spot.set === set && spot.show === show && spot.within === within)
        .map(({ box, off, values, held, at }) => {
          const name = nameOf(values);
          const node = drawn.get(`${set}|${name}`);
          if (!node) throw new Error(`The plugin made no ${set} for "${name}"`);
          return { name: [set, name].filter(Boolean).join(" "), box, off, node, held, at };
        });
      if (spots.length === 0) continue;
      const page = await openPage(
        browser,
        { id: item.id, show },
        { ...viewOf(show), scale: SCALE },
      );
      try {
        if (open) {
          await openUp(page, { how: open, select, within });
          await page.addStyleTag({ content: alone(select) });
        } else await page.addStyleTag({ content: CLOSED });
        // On a finer screen what opens finds its place to a finer step, and what comes and goes by
        // itself moves what is under it.
        const now = await page.locator(select).evaluateAll((all) =>
          all.map((element) => {
            const { x, y } = element.getBoundingClientRect();
            return [x + window.scrollX, y + window.scrollY] as const;
          }),
        );
        for (const spot of spots) {
          const place = now[open ? 0 : spot.at];
          if (place)
            spot.box = [
              ...([place[0] + spot.off[0], place[1] + spot.off[1]] as const),
              ...([spot.box[2], spot.box[3]] as const),
            ];
        }
        for (const state of [undefined, ...states]) {
          const own = spots.filter(({ held }) => held === state);
          if (own.length === 0) continue;
          const at = own.map((spot) => spot.at);
          const holder = state && (await Holder.of(page, select, at));
          await holder?.hold(state ?? null);
          shown.push(...(await checkPage(page, browser, own, file)));
          await holder?.release();
        }
      } finally {
        await page.close();
      }
    }
  }
  return shown;
}

const percent = (share: number) => `${(share * 100).toFixed(2)} %`;

/** One line about a component by day or by night. */
function lineOf(shown: readonly Shown[]): string {
  const shares = shown.map(({ share }) => share).sort((a, b) => a - b);
  const middle = shares[Math.floor(shares.length / 2)] ?? 0;
  const mean = shown.reduce((sum, { mean }) => sum + mean, 0) / Math.max(1, shown.length);
  return `half under ${percent(middle)}, worst ${percent(shares.at(-1) ?? 0)}, mean ${percent(mean)}`;
}

async function main(): Promise<number> {
  const { positionals: ids, values } = parseArgs({
    allowPositionals: true,
    options: {
      most: { type: "string" },
      layers: { type: "string", default: String(LAYERS) },
      out: { type: "string" },
      built: { type: "boolean", default: false },
    },
  });
  const most = Number(values.most ?? (ids.length > 0 ? Number.POSITIVE_INFINITY : 6));
  const layers = Number(values.layers);
  const { kit, failed: unread } = await makeKitData(
    { ids, layers, icons: ids.length > 0 ? 0 : Infinity, again: false, built: values.built },
    (line) => console.log(line),
  );
  const { file, notes } = await drawKit(kit);
  for (const note of notes) console.log(note);
  const out = values.out && resolve(values.out);
  if (out) mkdirSync(out, { recursive: true });
  const items = (await loadItems()).filter((item) => isDrawn(item) && item.id in kit.parts);
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  const results: Record<string, unknown> = {};
  const { failed } = await workThrough(
    items,
    async (item) => {
      const spots = spotsIn(kit.parts[item.id] as KitPart, readKept(item.id) as Kept);
      const shown = await checkPiece(browser, item as DrawnItem, spots, file, most);
      for (const mode of modes) {
        const own = shown.filter((one) => one.mode === mode);
        console.log(`${item.id}, ${mode}: ${own.length} variants, ${lineOf(own)}`);
        if (!out) continue;
        // The first is what a designer gets, and the worst are what has to be looked at.
        const worst = own.slice(1).sort((a, b) => b.share - a.share);
        const picked = [...own.slice(0, 1), ...worst.slice(0, 5)];
        writeFileSync(
          join(out, `${item.id}-${mode}.png`),
          await sheet(picked.map(({ pictures }) => pictures)),
        );
      }
      results[item.id] = shown.map(({ pictures: _, ...rest }) => rest);
    },
    { atOnce: 2 },
  );
  await browser.close();
  if (out) writeFileSync(join(out, "numbers.json"), JSON.stringify(results));
  failed.unshift(...unread);
  if (ids.length === 0) failed.push(...(await checkWhole(kit)));
  for (const line of failed) console.error(line);
  return failed.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = await main();
