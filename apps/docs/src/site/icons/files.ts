import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { type Art, type IconStyle, iconStyles, type Shapes } from "./art";
import { entriesOf, type IconList } from "./rows";

const COMMAND = "node scripts/docs/write-assets.ts";

/** A file that scripts/docs/assets/icons.ts writes. In development the page does without. */
function read<T>(name: string): T | undefined {
  const path = join(process.cwd(), "public", "icons", `${name}.json`);
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8")) as T;
  if (process.env.NODE_ENV === "production")
    throw new Error(`There is no public/icons/${name}.json yet: ${COMMAND}`);
}

const shapesOf = (style: IconStyle, category: string) => read<Shapes>(`${style}/${category}`);

/** The shapes in outline of a list, which stand in its page's HTML. */
export function firstShapes(list: IconList): Shapes {
  const files = new Map(list.map(([category]) => [category, shapesOf("outline", category)]));
  return Object.fromEntries(
    entriesOf(list).flatMap(({ icon: [id], category }) => {
      const art = files.get(category)?.[id];
      return art ? [[id, art]] : [];
    }),
  );
}

/** One icon in every style, for the switch between them. */
export function sampleOf(
  id: string,
  category: string,
): Readonly<Record<IconStyle, Art>> | undefined {
  const arts = iconStyles.flatMap((style) => {
    const art = shapesOf(style, category)?.[id];
    return art ? [[style, art] as const] : [];
  });
  return arts.length === iconStyles.length
    ? (Object.fromEntries(arts) as Record<IconStyle, Art>)
    : undefined;
}

/** The address of a style's archive, and how much it is to download when that is known. */
export function archive(style: IconStyle): { href: `/${string}`; size?: string } {
  const name = `glowyx-icons-${style}.zip`;
  const path = join(process.cwd(), "public", "icons", name);
  const href = `/icons/${name}` as const;
  if (!existsSync(path)) return { href };
  const { size } = statSync(path);
  return {
    href,
    size: size < 999_500 ? `${Math.round(size / 1e3)} kB` : `${(size / 1e6).toFixed(1)} MB`,
  };
}
