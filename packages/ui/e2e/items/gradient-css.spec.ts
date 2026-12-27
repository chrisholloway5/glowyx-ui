import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/gradient-css.fixture");
test.use({ viewport: { width: 640, height: 1000 } });

/** For each gradient: how far its pixels are from those of its copies, and from what colorAt says. */
async function compare(page: Page) {
  const png = (await page.screenshot({ scale: "css" })).toString("base64");
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const paint = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    paint.drawImage(image, 0, 0);
    const pixel = (x: number, y: number) => [...paint.getImageData(x, y, 1, 1).data.slice(0, 3)];
    const apart = (a: number[], b: number[]) =>
      Math.max(...a.map((channel, i) => Math.abs(channel - (b[i] ?? 0))));
    /** A colour of CSS on the white page. */
    const seen = (css: string) => {
      const dot = new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D;
      dot.fillStyle = "#fff";
      dot.fillRect(0, 0, 1, 1);
      dot.fillStyle = css;
      dot.fillRect(0, 0, 1, 1);
      return [...dot.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    return [...document.querySelectorAll<HTMLElement>("[data-css]")].map((row, at) => {
      const css = row.dataset.css ?? "";
      const far = { css, copy: 0, fallback: 0, colorAt: 0 };
      const y = at * 20 + 10;
      // Not at a hard edge, where one pixel is a mix of both.
      for (let x = 4; x < 200; x += 10) {
        far.copy = Math.max(far.copy, apart(pixel(x, y), pixel(x + 200, y)));
        far.fallback = Math.max(far.fallback, apart(pixel(x, y), pixel(x + 400, y)));
      }
      if (css.startsWith("linear-gradient(to right")) {
        const colors = JSON.parse(row.dataset.colors ?? "[]") as string[];
        colors.forEach((color, i) => {
          far.colorAt = Math.max(far.colorAt, apart(pixel(i * 10 + 4, y), seen(color)));
        });
      }
      return far;
    });
  }, png);
}

test("read and written again, 48 gradients give the picture that the browser gave", async ({
  page,
  browserName,
}) => {
  await open(page);
  const all = await compare(page);
  expect(all).toHaveLength(48);
  expect(all.filter(({ copy }) => copy > 1)).toEqual([]);
  // Safari's gradients cut off what sRGB doesn't have before they mix, and its `color-mix` after it. The
  // test below holds ours against that.
  const asMixed = all.filter(({ css }) => browserName !== "webkit" || !css.includes("0.7 0.25"));
  expect(asMixed.filter(({ fallback }) => fallback > 12)).toEqual([]);
  expect(asMixed.filter(({ colorAt }) => colorAt > 12)).toEqual([]);
});

test("a white or a clear end takes the other's hue, and colours beyond sRGB mix, as color-mix has it", async ({
  page,
}) => {
  await open(page);
  const far = await page.evaluate(() => {
    const { mixes } = window as unknown as { mixes: { css: string; ours: string }[] };
    const seen = (css: string) => {
      const dot = new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D;
      dot.fillStyle = "#fff";
      dot.fillRect(0, 0, 1, 1);
      dot.fillStyle = css;
      dot.fillRect(0, 0, 1, 1);
      return [...dot.getImageData(0, 0, 1, 1).data];
    };
    return mixes.map(({ css, ours }) => {
      const theirs = seen(css);
      return Math.max(...seen(ours).map((channel, i) => Math.abs(channel - (theirs[i] ?? 0))));
    });
  });
  expect(far).toHaveLength(25);
  expect(Math.max(...far)).toBeLessThan(8);
});
