/** The drawn icons as the docs site shows them: their names from the drawings' files, their shapes from the built package. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  type Art,
  componentName,
  type IconStyle,
  iconStyles,
} from "../../apps/docs/src/site/icons/art.ts";
import type { IconList, Tags } from "../../apps/docs/src/site/icons/rows.ts";
import { categories, type DrawingSource, drawingIds, iconsFolder } from "../icons/drawing.ts";

export type IconFacts = Pick<DrawingSource, "id" | "title" | "category" | "tags" | "mirror">;

let facts: readonly IconFacts[] | undefined;

/** Every drawing's names, by title. */
export function iconFacts(): readonly IconFacts[] {
  facts ??= drawingIds()
    .map((id) => JSON.parse(readFileSync(join(iconsFolder, `${id}.json`), "utf8")) as IconFacts)
    .sort((a, b) => a.title.localeCompare(b.title, "en") || (a.id < b.id ? -1 : 1));
  return facts;
}

/** The names of these icons, each category by title. */
export const listOf = (icons: readonly IconFacts[]): IconList =>
  categories.flatMap((category) => {
    const own = icons.filter((one) => one.category === category);
    const names = own.map(({ id, title, mirror }) =>
      mirror ? ([id, title, 1] as const) : ([id, title] as const),
    );
    return names.length > 0 ? [[category, names] as const] : [];
  });

export const tagsOf = (icons: readonly IconFacts[]): Tags =>
  Object.fromEntries(icons.map(({ id, tags }) => [id, tags]));

interface PathElement {
  props: {
    d: string;
    stroke?: string;
    strokeWidth?: number;
    style?: { opacity: string };
  };
}
/** A component as React keeps it, with the function that draws it. */
interface DrawnIcon {
  render: (props: object, ref: null) => { props: { children: unknown[] } };
}

/** The paths that a component of the package draws. So the site shows, and gives away, what an import brings. */
export function artOf(icon: unknown): Art {
  const { children } = (icon as DrawnIcon).render({}, null).props;
  const drawn: Art = {};
  for (const child of children) {
    if (typeof child !== "object" || child === null || !("props" in child)) continue;
    const { d, stroke, strokeWidth, style } = (child as PathElement).props;
    const width = stroke ? strokeWidth : undefined;
    if (style) {
      const opacity = Number(/([\d.]+)\)$/.exec(style.opacity)?.[1]);
      drawn.tone = { d, opacity, ...(width !== undefined && { width }) };
    } else if (width !== undefined) drawn.stroke = { d, width };
    else drawn.fill = d;
  }
  return drawn;
}

export type IconArts = ReadonlyMap<string, Readonly<Record<IconStyle, Art>>>;

/** Every drawing in every style, from packages/ui/dist. */
export async function iconArts(ids: readonly string[]): Promise<IconArts> {
  const built = join(iconsFolder, "..", "dist", "icons", "index.js");
  if (!existsSync(built)) throw new Error("There are no built icons yet: npm run build");
  const icons = (await import(pathToFileURL(built).href)) as Record<string, unknown>;
  return new Map(
    ids.map((id) => {
      const arts = iconStyles.map((style) => {
        const name = componentName(id, style);
        if (!icons[name]) throw new Error(`The built package has no ${name}: npm run build`);
        return [style, artOf(icons[name])] as const;
      });
      return [id, Object.fromEntries(arts) as Record<IconStyle, Art>];
    }),
  );
}
