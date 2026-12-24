import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { CategoryShapes, IconStyle, Shapes } from "./art";

const COMMAND = "node scripts/docs/write-assets.ts";

/** A file that scripts/docs/assets/icons.ts writes. In development the page does without. */
function read<T>(name: string): T | undefined {
  const path = join(process.cwd(), "public", "icons", `${name}.json`);
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8")) as T;
  if (process.env.NODE_ENV === "production")
    throw new Error(`There is no public/icons/${name}.json yet: ${COMMAND}`);
}

/** The first shapes in outline of a page, which stand in its HTML. */
export function firstShapes(ids: readonly string[]): Shapes {
  const all = read<Shapes>("outline") ?? {};
  return Object.fromEntries(ids.flatMap((id) => (all[id] ? [[id, all[id]]] : [])));
}

/** One icon in every style, for the switch between them. */
export const sampleOf = (id: string, category: string) =>
  read<CategoryShapes>(`categories/${category}`)?.[id];

/** The address of an archive, and how much it is to download when that is known. */
export function archive(style?: IconStyle): { href: `/${string}`; size?: string } {
  const name = `glowyx-icons${style ? `-${style}` : ""}.zip`;
  const path = join(process.cwd(), "public", "icons", name);
  const href = `/icons/${name}` as const;
  if (!existsSync(path)) return { href };
  const { size } = statSync(path);
  return {
    href,
    size: size < 999_500 ? `${Math.round(size / 1e3)} kB` : `${(size / 1e6).toFixed(1)} MB`,
  };
}
