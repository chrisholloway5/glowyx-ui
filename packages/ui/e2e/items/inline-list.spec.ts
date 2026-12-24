import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/inline-list.fixture");

for (const dir of ["ltr", "rtl"] as const) {
  test(`shows no sign at the start or the end of a line, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const place = page.getByTestId("facts");
    // Each sign, and whether what stands before it is on the same line.
    const signs = await place.evaluate((place) => {
      const box = place.getBoundingClientRect();
      return [...place.querySelectorAll("[data-slot=inline-list-item]")].slice(1).map((item) => {
        const sign = item.querySelector("[data-slot=inline-list-sign]")?.getBoundingClientRect();
        const before = item.previousElementSibling?.getBoundingClientRect();
        const same = before?.top === item.getBoundingClientRect().top;
        return { same, inside: !!sign && sign.left >= box.left - 1 && sign.right <= box.right + 1 };
      });
    });
    expect(signs.some(({ same }) => !same)).toBe(true);
    for (const { same, inside } of signs) expect(inside).toBe(same);
    // Outside means that nothing of it is painted: the strip beside the text is as white as the page.
    const side = await place.evaluate((place, dir) => {
      const { left, right, top, height } = place.getBoundingClientRect();
      return { x: dir === "ltr" ? left - 22 : right + 1, y: top, width: 21, height };
    }, dir);
    const shot = (await page.screenshot({ clip: side })).toString("base64");
    const dark = await page.evaluate(async (source) => {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), {
        width: image.width,
        height: image.height,
      });
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      return context
        .getImageData(0, 0, image.width, image.height)
        .data.some((value) => value < 200);
    }, shot);
    expect(dark).toBe(false);
  });
}

test("opens in the sentence, and goes on from the first new name", async ({ page }) => {
  await open(page);
  const text = page.locator("p");
  await expect(text).toHaveText("By Four minutes, Garden and 4 more.");
  const before = await text.evaluate((p) => (p as HTMLElement).offsetHeight);
  const button = page.getByRole("button", { name: "Show 4 more" });
  // The button makes the line no higher than a line of words.
  expect(before).toBeLessThan(30);
  await button.press("Enter");
  await expect(text).toHaveText(
    "By Four minutes, Garden, February, Ana Silva, Second edition and Roses.",
  );
  await expect(page.locator("[data-slot=inline-list-item]:focus")).toHaveText(/February/);
});
