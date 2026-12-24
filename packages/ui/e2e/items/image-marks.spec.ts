import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("image-marks");

/** How many of a hundred pixels differ clearly between two pictures of one size. */
const difference = (page: Page, pictures: Buffer[]) =>
  page.evaluate(
    async (sources) => {
      const [one, other] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image();
          image.src = `data:image/png;base64,${source}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          Object.assign(canvas, { width: image.width, height: image.height });
          const context = canvas.getContext("2d") as CanvasRenderingContext2D;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!one || one.length !== other?.length) return 100;
      let count = 0;
      for (let i = 0; i < one.length; i += 4) {
        const apart = [0, 1, 2].map((at) => Math.abs((one[i + at] ?? 0) - (other[i + at] ?? 0)));
        if (Math.max(...apart) > 60) count++;
      }
      return (count * 400) / one.length;
    },
    pictures.map((picture) => picture.toString("base64")),
  );

test("the file looks like the screen", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1300 });
  await open(page, "Both");
  const screen = await page.getByTestId("screen").screenshot();
  const file = await page.getByTestId("file").screenshot();
  // The edges of the letters are smoothed in two ways. A line that breaks elsewhere makes over 3.
  expect(await difference(page, [screen, file])).toBeLessThan(1.5);
});

test("no line of a text is wider than its mark", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1300 });
  await open(page, "Both");
  const over = await page.getByTestId("screen").evaluate((screen) =>
    [...screen.querySelectorAll<SVGGElement>("g[data-mark^=text]")].map((group) => {
      const room = { "40 300": 260, "340 300": 200, "580 300": 200 }[
        group.dataset.mark?.slice(5) ?? ""
      ];
      return Math.max(
        ...[...group.querySelectorAll("text")].map(
          (line) => line.getComputedTextLength() - (room ?? 300),
        ),
      );
    }),
  );
  expect(over).toHaveLength(5);
  expect(Math.max(...over)).toBeLessThanOrEqual(0);
});

test("nothing of what a bar covers is left in a file that was shrunk", async ({ page }) => {
  await open(page, "Shrunk");
  const red = await page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    const { data, width } = context.getImageData(0, 0, canvas.width, canvas.height);
    const at = (x: number, y: number) => [...data.slice(4 * (y * width + x)).slice(0, 4)];
    // The bar goes from 33.3 to 66.7: the pixels it only touches are black too.
    return { first: at(33, 33), last: at(66, 66), before: at(32, 32), after: at(67, 67) };
  });
  const [black, still] = [
    [0, 0, 0, 255],
    [255, 0, 0, 255],
  ];
  expect(red).toEqual({ first: black, last: black, before: still, after: still });
});
