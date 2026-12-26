import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/icon-tile.fixture");

for (const dark of [false, true]) {
  test(`every icon has 3:1 to its tile in ${dark ? "dark" : "light"} mode`, async ({ page }) => {
    // On the page's own colour, as in an app: without one Firefox takes a picture on white in the dark too.
    const host =
      "body { background: var(--background) } [data-testid=tones] svg { visibility: hidden }";
    await open(page, { dark, host });
    const box = page.getByTestId("tones");
    const picture = (await box.screenshot()).toString("base64");
    const contrasts = await box.evaluate(async (box, picture) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("no canvas");
      const light = (x: number, y: number) => {
        const [red = 0, green = 0, blue = 0] = Array.from(
          context.getImageData(x, y, 1, 1).data,
          (value) => {
            const part = value / 255;
            return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
          },
        );
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      const from = box.getBoundingClientRect();
      return Array.from(box.children, (tile) => {
        const { left, top, width, height } = tile.getBoundingClientRect();
        context.drawImage(image, 0, 0);
        const x = Math.round(left - from.left + width / 2);
        // The icon's lower edge, where a glow is at its strongest behind it.
        const fill = light(x, Math.round(top - from.top + height * 0.74));
        context.fillStyle = getComputedStyle(tile).color;
        context.fillRect(0, 0, 1, 1);
        const ink = light(0, 0);
        const { variant, tone } = (tile as HTMLElement).dataset;
        return {
          name: `${variant} ${tone}`,
          ratio: (Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05),
        };
      });
    }, picture);
    expect(contrasts).toHaveLength(24);
    for (const { name, ratio } of contrasts) expect(ratio, name).toBeGreaterThanOrEqual(3);
  });
}

test("keeps its square beside a word that has no room, and sizes its icon", async ({ page }) => {
  await open(page);
  const measure = (id: string) =>
    page.getByTestId(id).evaluate((tile) => {
      const [box, icon] = [tile, tile.querySelector("svg") ?? tile].map((each) =>
        each.getBoundingClientRect(),
      );
      return [box?.width, box?.height, icon?.width];
    });
  expect(await measure("beside")).toEqual([40, 40, 20]);
  expect(await measure("sm")).toEqual([32, 32, 16]);
  expect(await measure("md")).toEqual([40, 40, 20]);
  expect(await measure("lg")).toEqual([48, 48, 24]);
  expect(await measure("xl")).toEqual([64, 64, 32]);
});
