import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FontItem, Item, ThemeItem } from "../../../apps/docs/src/content/item.ts";
import { themeSort } from "../../../apps/docs/src/content/kinds.ts";
import { readThemeCss } from "../../../apps/docs/src/content/theme-css.ts";
import { exactHex } from "../../../apps/docs/src/theme/color.ts";
import type { MakerFont, ThemeStart } from "../../../apps/docs/src/theme/starts.ts";
import { repo, sourceOf } from "../../items/load.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

const OURS = "packages/ui/src/styles/tokens.css";
const THEMES = "packages/ui/src/themes";
const MAKER = "apps/docs/src/theme";

const read = (path: string) => readFileSync(join(repo, path), "utf8").replaceAll("\r\n", "\n");

/** The files under a folder that a kept theme is made of. */
const filesIn = (folder: string, wanted: (name: string) => boolean) =>
  existsSync(join(repo, folder))
    ? readdirSync(join(repo, folder))
        .filter(wanted)
        .sort()
        .map((name) => `${folder}/${name}`)
    : [];

/**
 * Another number whenever a theme that a visitor has kept would come out differently now: when a theme,
 * a variable or a rule of the maker has changed. The site then makes the kept one again.
 */
function version(): string {
  const files = [
    OURS,
    ...filesIn(THEMES, (name) => name.endsWith(".css")),
    ...filesIn(MAKER, (name) => /^[\w-]+\.ts$/.test(name)),
  ];
  const sum = createHash("sha256");
  for (const file of files) sum.update(file).update(read(file));
  return sum.digest("hex").slice(0, 8);
}

/** Where the maker begins with a theme: its main colour and its corner. */
function startOf(item: ThemeItem): ThemeStart[] {
  const file = sourceOf(item) ?? "";
  if (!existsSync(join(repo, file))) return [];
  const { light } = readThemeCss(read(file), file);
  const brand = exactHex(light.primary);
  const radius = /^([\d.]+)rem$/.exec(light.radius ?? "")?.[1];
  return brand ? [{ id: item.id, title: item.title, brand, radius: Number(radius ?? 1) }] : [];
}

/** The groups of the maker's list: fonts that a whole interface can be set in, and the pairings. */
const groups = { sans: "Sans", serif: "Serif", slab: "Slab" } as const;

const familyOf = ({ font }: FontItem) =>
  `${font.family}${font.dependency.startsWith("@fontsource-variable/") ? " Variable" : ""}`;

function fontOf(item: FontItem, byId: ReadonlyMap<string, Item>): MakerFont[] {
  const { id, title, about, pairing, font } = item;
  if (pairing) {
    // "Bookish Pairing" stands under the heading "Pairings".
    return [
      { id, title: title.replace(/ pairing$/i, ""), group: "Pairings", ...pairingOf(pairing) },
    ];
  }
  const group = about && about.class in groups && groups[about.class as keyof typeof groups];
  // A font for one script alone leaves the rest of an interface to another one.
  if (!group || !/^--font-(?:sans|serif)$/.test(font.variable)) return [];
  return [{ id, title, group, body: faceOf(item) }];

  function faceOf(each: FontItem) {
    return {
      family: familyOf(each),
      fallback: each.font.fallback,
      from: each.font.dependency,
      ...(each.font.weights && { weights: each.font.weights }),
    };
  }
  function pairingOf(jobs: NonNullable<FontItem["pairing"]>) {
    const face = (job: "heading" | "body" | "mono") => {
      const each = byId.get(jobs[job]);
      if (each?.kind !== "font") throw new Error(`${id}: there is no font "${jobs[job]}"`);
      return faceOf(each);
    };
    return { body: face("body"), heading: face("heading"), mono: face("mono") };
  }
}

const list = (rows: readonly object[]) =>
  `[\n${rows.map((row) => `  ${JSON.stringify(row)},\n`).join("")}]`;

/**
 * generated/theme-version.ts is on every page. generated/theme-starts.ts has our own theme's values and
 * the themes to start from, for whoever makes a theme, and generated/maker-fonts.ts the fonts for the
 * maker's page.
 */
export const themeData: PageWriter = (all) => {
  const byId = new Map(all.map((item) => [item.id, item]));
  const starts = all.flatMap((item) =>
    item.kind === "theme" && themeSort(item.id) === "theme" ? startOf(item) : [],
  );
  const fonts = all.flatMap((item) => (item.kind === "font" ? fontOf(item, byId) : []));
  const order = ["Pairings", ...Object.values(groups)];
  fonts.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  return new Map([
    ["generated/theme-version.ts", `${HEAD}export const themeVersion: string = "${version()}";\n`],
    [
      "generated/theme-starts.ts",
      `${HEAD}import type { ThemeValues } from "../content/theme-css.ts";
import type { ThemeStart } from "../theme/starts.ts";

export const ownTheme: ThemeValues = ${JSON.stringify(readThemeCss(read(OURS)), null, 2)};

export const themeStarts: readonly ThemeStart[] = ${list(starts)};
`,
    ],
    [
      "generated/maker-fonts.ts",
      `${HEAD}import type { MakerFont } from "../theme/starts.ts";

export const makerFonts: readonly MakerFont[] = ${list(fonts)};
`,
    ],
  ]);
};
