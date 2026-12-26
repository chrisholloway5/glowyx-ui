/** The kit's picture for its page in Figma's Community: some of its own components, as the plugin draws them. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Kit, KitVariable } from "../../apps/figma/src/kit.ts";
import { nameOf } from "../../apps/figma/src/sets.ts";
import { shoot } from "./compare.ts";
import { drawKit, drawnIn } from "./drawn.ts";
import type { StandInNode } from "./stand-in/nodes.ts";
import { type Mode, Picture } from "./stand-in/picture.ts";

/** What Figma asks for. */
const [WIDE, HIGH] = [1920, 1080];
const [GAP, COLUMN] = [28, 310];

/** Component sets by their ids, under one another. The last column is the kit by night. */
export const COLUMNS: readonly { left: number; mode: Mode; up: number; sets: readonly string[] }[] =
  [
    {
      ...{ left: 866, mode: "Light", up: 48 },
      sets: [
        "area-chart",
        "button",
        "choice-card",
        "calendar",
        "slider",
        "payment-method-picker",
        "select/list",
      ],
    },
    {
      ...{ left: 866 + COLUMN + GAP, mode: "Light", up: 96 },
      sets: [
        "activity-feed",
        "segmented-control",
        "user-menu/menu",
        "input",
        "poll",
        "date-picker",
        "voucher",
      ],
    },
    {
      ...{ left: 1582, mode: "Dark", up: 60 },
      sets: [
        "month-picker/months",
        "search-field",
        "radial-bar-chart",
        "audio-player",
        "comment",
        "store-credit",
        "tabs",
      ],
    },
  ];
/** Where the night begins. */
const NIGHT = 1582 - GAP;

const colourOf = ({ variables }: Kit, name: string, mode: Mode): string => {
  const found = variables.find((variable: KitVariable) => variable.name === name);
  const value = mode === "Dark" ? (found?.dark ?? found?.light) : found?.light;
  if (!Array.isArray(value)) throw new Error(`The kit has no colour "${name}"`);
  const [r = 0, g = 0, b = 0, a = 1] = value as readonly number[];
  return `rgba(${[r, g, b].map((part) => Math.round(part * 255)).join(",")},${a})`;
};

const thousands = (count: number) => count.toLocaleString("en-US");

/** Draws the cover into a folder. A set that the kit doesn't have is passed over. */
export async function makeCover(kit: Kit, folder: string): Promise<string> {
  const { file } = await drawKit(kit);
  const drawn = drawnIn(file);
  /** The first variant of a set is the one that a designer gets. */
  const first = new Map<string, StandInNode>();
  for (const { component } of Object.values(kit.parts))
    for (const { id, variants } of component.sets) {
      const node = variants[0] && drawn.get(`${id}|${nameOf(variants[0].values)}`);
      if (node) first.set(id, node);
    }
  const pictures = { Light: new Picture(file, "Light"), Dark: new Picture(file, "Dark") };
  const columns = COLUMNS.map(({ left, mode, up, sets }) => {
    let top = -up;
    const parts = sets.flatMap((id) => {
      const node = first.get(id);
      if (!node || top > HIGH) return [];
      const scale = Math.min(1, COLUMN / node.width);
      const across = left + (COLUMN - node.width * scale) / 2;
      const place = `position:absolute;left:${across}px;top:${top}px;transform:scale(${scale});transform-origin:0 0`;
      top += node.height * scale + GAP;
      return [`<div style="${place}">${pictures[mode].draw(node, [0, 0])}</div>`];
    });
    return parts.join("");
  });
  const icons = kit.icons.reduce((sum, { count }) => sum + count, 0);
  const [ink, soft] = ["foreground", "muted-foreground"].map((name) =>
    colourOf(kit, name, "Light"),
  );
  const html = `<div style="position:absolute;inset:0;overflow:hidden">
<div style="position:absolute;left:${NIGHT}px;top:0;width:${WIDE - NIGHT}px;height:${HIGH}px;background:${colourOf(kit, "background", "Dark")}"></div>
${columns.join("")}
<div style="position:absolute;left:112px;top:0;width:680px;height:${HIGH}px;display:flex;flex-direction:column;justify-content:center;color:${ink}">
<div style="font:700 112px/1.05 Inter;letter-spacing:-0.035em">Glowyx UI</div>
<div style="font:500 44px/1.3 Inter;letter-spacing:-0.015em;margin-top:24px">The React library<br>as a Figma kit</div>
<div style="font:400 28px/1.55 Inter;color:${soft};margin-top:44px">${thousands(Object.keys(kit.parts).length)} components with their variants<br>${thousands(icons)} icons<br>Variables and styles, light and dark</div>
</div></div>`;
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  try {
    const size = { width: WIDE, height: HIGH, scale: 1 };
    const path = join(folder, "cover.png");
    writeFileSync(path, await shoot(browser, html, size, colourOf(kit, "background", "Light")));
    return path;
  } finally {
    await browser.close();
  }
}
