import { existsSync } from "node:fs";
import { join } from "node:path";
import { addressOf } from "@/content/address";
import { pictureSize } from "./picture-size";

export interface PictureFile {
  src: string;
  /** Its smaller files, which a phone takes: beside boat.webp those named boat-960.webp and boat-480.webp. */
  srcSet: string | undefined;
  width: number;
  height: number;
}

const FOLDER = "public/pictures";

/** A picture of public/pictures/ with its size, so that the page keeps its place until it comes. */
export function pictureOf(file: string): PictureFile {
  const path = join(process.cwd(), FOLDER, file);
  if (!existsSync(path)) throw new Error(`${FOLDER}/${file} isn't there`);
  const { width, height } = pictureSize(path);
  const at = (name: string) => addressOf(`/pictures/${name}`);
  const smaller = [480, 960]
    .map((each) => [file.replace(/(?=\.\w+$)/, `-${each}`), each] as const)
    .filter(([name, each]) => each < width && existsSync(join(process.cwd(), FOLDER, name)));
  const all = [...smaller, [file, width] as const];
  return {
    src: at(file),
    srcSet: smaller.length
      ? all.map(([name, each]) => `${at(name)} ${each}w`).join(", ")
      : undefined,
    width,
    height,
  };
}
