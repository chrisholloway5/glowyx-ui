/**
 * The icons for the kit. Every style is a filled outline: in Figma a line keeps its width when an icon
 * is made larger, while in the library the whole icon grows.
 */
import { createHash } from "node:crypto";
import {
  type IconStyle,
  iconStyles,
  type KitIcon,
  type KitShape,
} from "../../apps/figma/src/kit.ts";
import { type Drawing, drawingIds, iconsFolder, readDrawing } from "../icons/drawing.ts";
import { parsePath, type Subpath } from "../icons/geometry.ts";
import { forEach } from "../icons/pool.ts";
import { Region } from "../icons/regions.ts";
import { type Art, art } from "../icons/styles.ts";
import { boundsOf, pathData } from "./shapes.ts";

/** From its own corner, as Figma lays out a vector. */
function shapeOf(outline: readonly Subpath[], opacity?: number): KitShape | undefined {
  if (outline.length === 0) return undefined;
  const { left, top } = boundsOf(outline);
  const short = (x: number) => Math.round(x * 1000) / 1000 + 0;
  return {
    x: short(left),
    y: short(top),
    data: pathData(outline, -left, -top),
    ...(opacity !== undefined && { opacity }),
  };
}

/** The ink of a style and what lies pale under it. */
export function layersOf({ tone, stroke, fill }: Art): KitIcon["styles"][IconStyle] {
  const parts = [
    ...(stroke ? [Region.stroke(parsePath(stroke.d), stroke.width)] : []),
    ...(fill ? [Region.fill(parsePath(fill))] : []),
  ];
  const ink = shapeOf(parts.reduce((all, part) => all.plus(part), Region.empty()).outline());
  const pale =
    tone &&
    shapeOf(
      (tone.width === undefined
        ? Region.fill(parsePath(tone.d))
        : Region.stroke(parsePath(tone.d), tone.width)
      ).outline(),
      tone.opacity,
    );
  return { ...(pale && { tone: pale }), ...(ink && { ink }) };
}

export function iconOf(drawing: Drawing): KitIcon {
  const styles = Object.fromEntries(
    iconStyles.map((style) => [style, layersOf(art(drawing, style))]),
  ) as unknown as KitIcon["styles"];
  const { id, title, tags } = drawing;
  const print = createHash("sha1").update(JSON.stringify(styles)).digest("base64url").slice(0, 12);
  return { id, title, tags: [title, ...tags], styles, print };
}

/** "Social media" for "social-media". */
const titleOf = (category: string) =>
  category === "ai"
    ? "AI"
    : category.charAt(0).toUpperCase() + category.slice(1).replace(/-/g, " ");

export interface IconCategory {
  id: string;
  title: string;
  icons: KitIcon[];
}

/** One icon with its category. pool.ts calls it by its name. */
export function readIcon(id: string, folder: string): { category: string; icon: KitIcon } {
  const drawing = readDrawing(id, folder);
  const [problem] = drawing.problems;
  if (problem) throw new Error(`${id}: ${problem}`);
  return { category: drawing.category, icon: iconOf(drawing) };
}

/** Every icon, by its category, or only these. */
export async function readIcons(ids: readonly string[] = drawingIds()): Promise<IconCategory[]> {
  const found = new Map<string, KitIcon[]>();
  const all = await forEach(new URL(import.meta.url), readIcon, ids, iconsFolder);
  for (const { category, icon } of all) found.set(category, [...(found.get(category) ?? []), icon]);
  return [...found]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([id, icons]) => ({ id, title: titleOf(id), icons }));
}
