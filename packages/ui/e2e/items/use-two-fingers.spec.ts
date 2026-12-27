import { expect, test } from "@playwright/test";
import { fingersOn } from "./fingers.js";
import { itemPage } from "./page.js";

const { open } = itemPage("use-two-fingers");

test.use({ hasTouch: true });

test("goes on, and ends, when what the fingers came down on is replaced @engines", async ({
  page,
}) => {
  await open(page, "Swap");
  const touch = await fingersOn(page);
  await touch("touchStart", [{ x: 80, y: 100, id: 0 }]);
  await touch("touchStart", [
    { x: 80, y: 100, id: 0 },
    { x: 120, y: 100, id: 1 },
  ]);
  await expect(page.getByText("Sharp")).toBeVisible();
  // Out of the element, and lifted there.
  for (const by of [20, 40, 80, 120]) {
    await touch("touchMove", [
      { x: 80, y: 100, id: 0 },
      { x: 120 + by, y: 100, id: 1 },
    ]);
  }
  await expect(page.getByTestId("scale")).toHaveText("4.0");
  await touch("touchEnd", []);
  await expect(page.getByTestId("calls")).toHaveText("start end");
  await expect(page.getByText("Rough")).toBeVisible();
});

for (const [scene, scrolls] of [
  ["Swap", false],
  ["Pan", true],
] as const) {
  test(`${scrolls ? "leaves one finger to the page with pan" : "keeps one finger from scrolling"} @engines`, async ({
    page,
  }) => {
    await open(page, scene);
    const touch = await fingersOn(page);
    await touch("touchStart", [{ x: 100, y: 180 }]);
    for (const y of [160, 130, 100, 60]) await touch("touchMove", [{ x: 100, y }]);
    await touch("touchEnd", []);
    const top = expect.poll(() => page.evaluate(() => scrollY));
    if (scrolls) await top.toBeGreaterThan(50);
    else await top.toBe(0);
    await expect(page.getByTestId("calls")).toHaveText("");
  });
}

test("hears two fingers with pan as well @engines", async ({ page }) => {
  await open(page, "Pan");
  const touch = await fingersOn(page);
  const fingers = (apart: number) => [
    { x: 100 - apart / 2, y: 100, id: 0 },
    { x: 100 + apart / 2, y: 100, id: 1 },
  ];
  await touch("touchStart", fingers(40).slice(0, 1));
  await touch("touchStart", fingers(40));
  for (const apart of [50, 60, 70, 80]) await touch("touchMove", fingers(apart));
  await expect(page.getByTestId("scale")).toHaveText("2.0");
  await touch("touchEnd", []);
  await expect(page.getByTestId("calls")).toHaveText("start end");
});
