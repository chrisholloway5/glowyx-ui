import { readFileSync } from "node:fs";
import { join } from "node:path";
import { converter, parse } from "culori";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { readThemeCss } from "../../apps/docs/src/content/theme-css.ts";
import { icons } from "./icons.ts";

const repo = join(import.meta.dirname, "..", "..");
const kept = (name: string) => join(repo, "apps", "docs", "src", "app", name);

/** Red, green, blue and opacity of every pixel, and how wide the picture is. */
async function pixels(picture: string | Buffer) {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

describe("the site's icon as a picture", () => {
  it.each(Object.entries(icons))("%s is the drawing as it stands", async (name, draw) => {
    const [there, drawn] = [await pixels(kept(name)), await pixels(await draw())];
    expect([there.width, there.height]).toEqual([drawn.width, drawn.height]);
    // Another system may round the last bit another way.
    const furthest = there.data.reduce(
      (most, value, at) => Math.max(most, Math.abs(value - (drawn.data[at] ?? 0))),
      0,
    );
    expect(furthest).toBeLessThanOrEqual(2);
  });

  it("is clear in its corners, but not where a phone cuts them", async () => {
    expect((await pixels(kept("icon1.png"))).data[3]).toBe(0);
    expect((await pixels(kept("apple-icon.png"))).data[3]).toBe(255);
  });

  it("has the theme's own colour", async () => {
    const css = readFileSync(join(repo, "packages/ui/src/styles/tokens.css"), "utf8");
    const primary = converter("rgb")(parse(readThemeCss(css).light.primary ?? ""));
    const { data } = await pixels(kept("apple-icon.png"));
    const channels = [primary?.r, primary?.g, primary?.b].map((value = 0) => value * 255);
    channels.forEach((value, at) => {
      expect(Math.abs(value - (data[at] ?? 0))).toBeLessThanOrEqual(1);
    });
  });
});
