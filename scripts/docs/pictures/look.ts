/** Looks at finished pictures: which say little, and all of them on one sheet for people to look at. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

/** Small and grey, which is enough to tell pictures apart. */
const SMALL = { width: 64, height: 40 };
/** When what is painted lies within less than this share of the plate, the plate is nearly empty. */
const LITTLE = 0.05;
/** Pictures whose points differ by less than this, out of 255, look the same. */
const SAME = 1;

/** Sharp keeps a file that it opened itself open for a while, and then Windows can't remove it. */
const open = (file: string) => sharp(readFileSync(file));

async function grey(file: string): Promise<Uint8Array> {
  const { width, height } = SMALL;
  return open(file).resize(width, height, { fit: "fill" }).greyscale().raw().toBuffer();
}

/** The share of the plate that holds all that isn't its ground, which is the colour of its corner. */
async function filled(file: string): Promise<number> {
  const { data, info } = await open(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const ground = data.subarray(0, 3);
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let at = 0; at < data.length; at += 3) {
    let far = 0;
    for (const c of [0, 1, 2]) far += Math.abs((data[at + c] ?? 0) - (ground[c] ?? 0));
    if (far <= 20) continue;
    const x = (at / 3) % info.width;
    const y = Math.floor(at / 3 / info.width);
    [left, right] = [Math.min(left, x), Math.max(right, x + 1)];
    [top, bottom] = [Math.min(top, y), Math.max(bottom, y + 1)];
  }
  return right > left ? ((right - left) * (bottom - top)) / (info.width * info.height) : 0;
}

const apart = (a: Uint8Array, b: Uint8Array) =>
  a.reduce((sum, value, at) => sum + Math.abs(value - (b[at] ?? 0)), 0) / a.length;

/** One line for each of these pictures that shows little, or nearly what another one of all shows. */
export async function sayLittle(
  folder: string,
  ids: readonly string[],
  all: readonly string[],
): Promise<string[]> {
  const fileOf = (id: string) => join(folder, `${id}-light.webp`);
  const there = all.filter((id) => existsSync(fileOf(id)));
  const looks = new Map<string, Uint8Array>();
  for (const id of there) looks.set(id, await grey(fileOf(id)));
  const problems: string[] = [];
  for (const id of ids.filter((id) => looks.has(id))) {
    const share = await filled(fileOf(id));
    if (share < LITTLE) problems.push(`${id}: ${(share * 100).toFixed(1)}% of its plate is filled`);
    const own = looks.get(id) as Uint8Array;
    const twin = there.find((other) => other !== id && apart(own, looks.get(other) ?? own) < SAME);
    if (twin) problems.push(`${id}: looks like ${twin}`);
  }
  return problems;
}

/** Puts pictures side by side with their names, each in light and in dark. */
export async function sheet(folder: string, ids: readonly string[], file: string): Promise<void> {
  const [width, height, line, gap, columns] = [320, 200, 24, 12, 3];
  const parts = [];
  for (const [at, id] of ids.entries()) {
    const left = gap + (at % columns) * (2 * width + 2 * gap);
    const top = gap + Math.floor(at / columns) * (height + line + gap);
    parts.push({
      input: Buffer.from(
        `<svg width="${2 * width}" height="${line}"><text y="16" font-family="sans-serif" font-size="14">${id}</text></svg>`,
      ),
      left,
      top,
    });
    for (const [i, mode] of ["light", "dark"].entries()) {
      const picture = join(folder, `${id}-${mode}.webp`);
      if (!existsSync(picture)) continue;
      const input = await open(picture).resize(width, height, { fit: "contain" }).toBuffer();
      parts.push({ input, left: left + i * (width + 2), top: top + line });
    }
  }
  const rows = Math.ceil(ids.length / columns);
  await sharp({
    create: {
      width: gap + columns * (2 * width + 2 * gap),
      height: gap + rows * (height + line + gap),
      channels: 3,
      background: "#d4d4d8",
    },
  })
    .composite(parts)
    .png()
    .toFile(file);
}
