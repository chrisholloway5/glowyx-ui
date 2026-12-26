/**
 * Holds the kit's icons against the package's own, in every style, by day and by night. The plugin draws
 * them in the stand-in for Figma. Needs the built package (npm run build).
 *   node scripts/figma/check-icons.ts                  twenty, spread over all of them
 *   node scripts/figma/check-icons.ts search calendar  these
 *     --most 100        so many instead of twenty
 *     --out <folder>    puts a sheet with the worst ones there: the real one, the kit's, what differs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Browser } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type IconStyle, iconStyles, type Kit } from "../../apps/figma/src/kit.ts";
import { makeKit } from "../../apps/figma/src/make.ts";
import { byMark, markOf } from "../../apps/figma/src/marks.ts";
import type { Icon } from "../../packages/ui/src/lib/create-icon.tsx";
import { componentName } from "../icons/build.ts";
import { drawingIds } from "../icons/drawing.ts";
import { beginningOf, fileName } from "../icons/files.ts";
import { repo } from "../items/load.ts";
import { compare, type Difference, sheet, shoot, type Three } from "./compare.ts";
import { kitFonts } from "./fonts.ts";
import { sourceOf } from "./gather.ts";
import { readIcons } from "./icons.ts";
import { makeStandIn } from "./stand-in/figma.ts";
import { StandInComponentSet, type StandInNode, StandInSection } from "./stand-in/nodes.ts";
import { Picture } from "./stand-in/picture.ts";

const SIZE = 24;
/** Large enough to see where a line ends. */
const SCALE = 4;
const PER_ROW = 20;
const STEP = SIZE + 8;
const modes = {
  light: { name: "Light", ink: "rgb(10 10 10)", ground: "rgb(255 255 255)" },
  dark: { name: "Dark", ink: "rgb(250 250 250)", ground: "rgb(10 10 10)" },
} as const;

/** A kit of only icons, and the one colour that they have. */
const kitOf = async (ids: readonly string[]): Promise<Kit> => {
  const icons = await readIcons(ids);
  return {
    ...{ version: "0.0.0", fonts: kitFonts, categories: [], parts: {} },
    ...{ textStyles: [], effectStyles: [] },
    variables: [
      {
        ...{ name: "foreground", path: "core/foreground", description: "", scopes: ["ALL_SCOPES"] },
        ...{ collection: "Colours", type: "COLOR" },
        light: [10 / 255, 10 / 255, 10 / 255, 1],
        dark: [250 / 255, 250 / 255, 250 / 255, 1],
      },
    ],
    icons: icons.map(({ id, title, icons }) => ({ id, title, count: icons.length })),
    iconSets: Object.fromEntries(icons.map(({ id, icons }) => [id, icons])),
  };
};

interface Shown extends Difference {
  name: string;
  mode: keyof typeof modes;
  pictures: Three;
}

/** Every icon that the plugin made, as "search solid". */
async function drawn(ids: readonly string[]) {
  const { figma, document: file } = makeStandIn();
  await makeKit(figma, sourceOf(await kitOf(ids)), { icons: true, components: [], dark: true });
  const found = new Map<string, StandInNode>();
  const look = (nodes: readonly StandInNode[]) => {
    for (const node of nodes) {
      const [, id] = /^icon:(.*)$/.exec(markOf(node)) ?? [];
      if (id && node instanceof StandInComponentSet)
        for (const [mark, child] of byMark(node.children))
          found.set(`${id} ${mark.replace(/^variant:/, "")}`, child as StandInNode);
      else if (node instanceof StandInSection) look(node.children);
    }
  };
  for (const page of file.pages) look(page.children);
  return { file, found };
}

/** The package's own component, as the HTML it gives. */
async function realOne(id: string, style: IconStyle): Promise<string> {
  const path = join(repo, "packages", "ui", "dist", "icons", `${fileName(beginningOf(id))}.js`);
  const all = (await import(pathToFileURL(path).href)) as Record<string, Icon>;
  const component = all[componentName(id, style)];
  if (!component) throw new Error(`The package has no ${componentName(id, style)}`);
  return renderToStaticMarkup(createElement(component, { size: SIZE }));
}

/** Some icons, in every style and by day and by night, drawn by both. */
async function checkSome(browser: Browser, ids: readonly string[]): Promise<Shown[]> {
  const { file, found } = await drawn(ids);
  const names = ids.flatMap((id) => iconStyles.map((style) => [id, style] as const));
  const placed = await Promise.all(
    names.map(async ([id, style], at) => {
      const node = found.get(`${id} ${style}`);
      if (!node) throw new Error(`The plugin made no ${style} ${id}`);
      const place = [8 + (at % PER_ROW) * STEP, 8 + Math.floor(at / PER_ROW) * STEP] as const;
      return { name: `${id} ${style}`, node, place, real: await realOne(id, style) };
    }),
  );
  const size = {
    width: 8 + PER_ROW * STEP,
    height: 8 + Math.ceil(names.length / PER_ROW) * STEP,
    scale: SCALE,
  };
  const shown: Shown[] = [];
  for (const [mode, { name, ink, ground }] of Object.entries(modes)) {
    const picture = new Picture(file, name);
    const real = placed.map(
      ({ real, place: [x, y] }) =>
        `<div style="position:absolute;left:${x}px;top:${y}px;color:${ink};line-height:0">${real}</div>`,
    );
    const kit = placed.map(({ node, place }) => picture.draw(node, place));
    const [a, b] = [
      await shoot(browser, real.join(""), size, ground),
      await shoot(browser, kit.join(""), size, ground),
    ];
    for (const { name, place } of placed) {
      const [x, y] = place.map((at) => (at - 2) * SCALE) as [number, number];
      const side = (SIZE + 4) * SCALE;
      const found = await compare(a, b, [x, y, side, side]);
      shown.push({ name, mode: mode as keyof typeof modes, ...found });
    }
  }
  return shown;
}

/** A pixel at the edge of a line may be a shade off. More of them than this is another drawing. */
const MOST_OFF = 0.02;
/** So many icons in one picture. */
const AT_ONCE = 100;

async function main(): Promise<number> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { most: { type: "string", default: "20" }, out: { type: "string" } },
  });
  const all = drawingIds();
  const most = Math.min(all.length, Number(values.most));
  const spread = Array.from(
    { length: most },
    (_, at) => all[Math.floor((at * all.length) / most)] as string,
  );
  const ids = positionals.length > 0 ? positionals : spread;
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  const shown: Shown[] = [];
  for (let at = 0; at < ids.length; at += AT_ONCE)
    shown.push(...(await checkSome(browser, ids.slice(at, at + AT_ONCE))));
  await browser.close();
  const percent = (share = 0) => `${(share * 100).toFixed(2)} %`;
  for (const mode of ["light", "dark"] as const) {
    const own = shown.filter((one) => one.mode === mode).sort((a, b) => b.share - a.share);
    const middle = own[Math.floor(own.length / 2)]?.share;
    const [worst] = own;
    console.log(
      `${ids.length} icons, ${mode}: ${own.length} drawings, half under ${percent(middle)}, worst ${percent(worst?.share)} (${worst?.name})`,
    );
    if (!values.out) continue;
    mkdirSync(resolve(values.out), { recursive: true });
    writeFileSync(
      join(resolve(values.out), `icons-${mode}.png`),
      await sheet(own.slice(0, 8).map(({ pictures }) => pictures)),
    );
  }
  const off = shown.filter(({ share }) => share > MOST_OFF);
  for (const { name, mode, share } of off)
    console.error(`${name}, ${mode}: ${percent(share)} of it differs`);
  return off.length > 0 ? 1 : 0;
}

process.exitCode = await main();
