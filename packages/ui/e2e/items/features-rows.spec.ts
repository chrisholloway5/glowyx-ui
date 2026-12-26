import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "features-rows", show: "block" };

/** For each row whether its picture stands at the start of the window, and how the words stand to it. */
const rows = (page: Page) =>
  page.locator("[data-slot=section] h3").evaluateAll((titles) =>
    titles.map((title) => {
      const words = title.parentElement?.parentElement as HTMLElement;
      const picture = words.nextElementSibling as HTMLElement;
      const [a, b] = [words.getBoundingClientRect(), picture.getBoundingClientRect()];
      return { left: b.left < a.left, below: b.top >= a.bottom };
    }),
  );

test("the pictures change sides on a wide page, and begin on the other side from right to left", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  expect((await rows(page)).map(({ left }) => left)).toEqual([true, false, true]);
  await openPiece(page, show, { dir: "rtl" });
  expect((await rows(page)).map(({ left }) => left)).toEqual([false, true, false]);
});

for (const dir of ["ltr", "rtl"] as const)
  test(`the line leads from row to row without a gap, and over no words, ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openPiece(page, show, {
      props: { look: "connected" },
      ...(dir === "rtl" && { dir }),
    });
    const pieces = await page.locator("[data-slot=section] h3").evaluateAll((titles) =>
      titles.map((title) => {
        const words = title.parentElement as HTMLElement;
        const row = words.parentElement?.parentElement as HTMLElement;
        const [line, , picture] = [...row.children].map((one) => one.getBoundingClientRect());
        if (!line || !picture) throw new Error("A row has a line, words and a picture");
        const text = words.getBoundingClientRect();
        const middle = row.getBoundingClientRect().left + row.getBoundingClientRect().width / 2;
        // The side that is not in the middle of the page goes down between the words and the picture.
        const down = Math.abs(line.left - middle) < 1 ? line.right : line.left;
        const [near, far] = text.left < picture.left ? [text, picture] : [picture, text];
        return {
          top: line.top,
          bottom: line.bottom,
          meets: Math.min(Math.abs(line.left - middle), Math.abs(line.right - middle)),
          free: Math.min(down - near.right, far.left - down),
        };
      }),
    );
    for (const [index, { bottom, meets, free }] of pieces.entries()) {
      expect(meets).toBeLessThan(1);
      expect(free).toBeGreaterThan(16);
      const next = pieces[index + 1];
      if (next) expect(Math.abs(bottom - 1 - next.top)).toBeLessThan(0.6);
    }
  });

test("the sides change from picture to picture, also past a row without one", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const row = (label: string, picture?: string) => ({
    label,
    title: label,
    description: "",
    picture,
  });
  await openPiece(page, show, {
    props: { rows: [row("One", "A picture"), row("Two"), row("Three", "A picture")] },
  });
  const sides = await page
    .getByText("A picture")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().left < innerWidth / 3));
  expect(sides).toEqual([true, false]);
});

test("a tablet has all pictures on one side, and a phone each below its words", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await openPiece(page, show);
  expect((await rows(page)).map(({ left }) => left)).toEqual([false, false, false]);
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await rows(page)).map(({ below }) => below)).toEqual([true, true, true]);
});
