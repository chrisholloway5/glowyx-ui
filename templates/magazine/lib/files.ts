import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pictureSize } from "./picture-size";

const at = (path: string) => join(process.cwd(), path);

/** The Markdown files of a folder of content/, by their names without the ending. */
export function markdownIn(folder: string): { name: string; file: string; source: string }[] {
  return readdirSync(at(folder))
    .filter((name) => name.endsWith(".md") && !name.startsWith("."))
    .sort()
    .map((name) => {
      const file = `${folder}/${name}`;
      return { name: name.slice(0, -3), file, source: readFileSync(at(file), "utf8") };
    });
}

export const read = (file: string) => readFileSync(at(file), "utf8");

/** The size of a picture in public/pictures/, so that the page keeps its place. */
export function sizeOfPicture(name: string): { width: number; height: number } {
  const path = at(`public/pictures/${name}`);
  if (!existsSync(path)) throw new Error(`public/pictures/${name} isn't there`);
  return pictureSize(path);
}

export const hasPicture = (name: string) => existsSync(at(`public/pictures/${name}`));

/** Keeps what was read while a site is built. While one writes, it is read anew each time. */
export function kept<T>(make: () => T): () => T {
  let known: { value: T } | undefined;
  return () => {
    if (known) return known.value;
    const value = make();
    if (process.env.NODE_ENV === "production") known = { value };
    return value;
  };
}
