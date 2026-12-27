import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { compare } from "./compare.ts";

/** A white picture of 20 by 10, with a bar of a colour in it. */
const picture = (bar: { left: number; colour: string }) =>
  sharp({ create: { width: 20, height: 10, channels: 3, background: "white" } })
    .composite([
      {
        input: { create: { width: 2, height: 10, channels: 3, background: bar.colour } },
        ...{ left: bar.left, top: 0 },
      },
    ])
    .png()
    .toBuffer();

describe("two pictures", () => {
  it("that are alike differ in nothing", async () => {
    const one = await picture({ left: 4, colour: "black" });
    expect(await compare(one, one, [0, 0, 20, 10])).toMatchObject({ share: 0, mean: 0 });
  });

  it("differ by the share of pixels that are clearly off, within the part that is asked for", async () => {
    const one = await picture({ left: 4, colour: "black" });
    const other = await picture({ left: 8, colour: "black" });
    expect((await compare(one, other, [0, 0, 20, 10])).share).toBeCloseTo(0.2);
    expect((await compare(one, other, [0, 0, 6, 10])).share).toBeCloseTo(2 / 6);
    expect((await compare(one, other, [12, 0, 8, 10])).share).toBe(0);
  });

  it("don't differ by a shade that nobody sees, but the mean says it", async () => {
    const one = await picture({ left: 4, colour: "#101010" });
    const other = await picture({ left: 4, colour: "#181818" });
    const { share, mean } = await compare(one, other, [0, 0, 20, 10]);
    expect(share).toBe(0);
    expect(mean).toBeGreaterThan(0);
  });
});
