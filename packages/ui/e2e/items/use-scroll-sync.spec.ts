import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-scroll-sync.fixture", "body{margin:0}");

/** How far through each box is, down and along, in percent. */
const shares = (page: Page) =>
  page.evaluate(() =>
    ["short", "long", "rtl"].map((id) => {
      const box = document.querySelector(`[data-testid=${id}]`);
      if (!box) throw new Error(id);
      const share = (at: number, whole: number, view: number) =>
        Math.round((Math.abs(at) / (whole - view)) * 100);
      return [
        share(box.scrollTop, box.scrollHeight, box.clientHeight),
        share(box.scrollLeft, box.scrollWidth, box.clientWidth),
      ];
    }),
  );

test("the others follow, and none leads back", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const to = (id: string, share: number) =>
    page.getByTestId(id).evaluate((box, share) => {
      const sign = box.matches("[dir=rtl]") ? -1 : 1;
      box.scrollTo({
        top: (box.scrollHeight - box.clientHeight) * share,
        left: sign * (box.scrollWidth - box.clientWidth) * share,
        behavior: "instant",
      });
    }, share);

  for (const [id, share] of [
    ["short", 0.5],
    ["long", 0.25],
    ["rtl", 0.75],
    ["short", 1],
    ["rtl", 0],
  ] as const) {
    await to(id, share);
    const all = Array(3).fill([share * 100, share * 100]);
    await expect.poll(() => shares(page)).toEqual(all);
    // The events of the followers have come by then, and nothing moves on.
    await page.waitForTimeout(100);
    expect(await shares(page)).toEqual(all);
  }
});

test("a wheel leads from whichever box it turns over", async ({ page }) => {
  await open(page);
  for (const id of ["short", "rtl", "short"]) {
    const [before] = await shares(page);
    await page.getByTestId(id).hover();
    await page.mouse.wheel(0, 90);
    await expect.poll(async () => (await shares(page))[0]?.[0]).toBeGreaterThan(before?.[0] ?? 0);
    await page.waitForTimeout(250);
    const [first, ...others] = (await shares(page)).map(([down]) => down ?? 0);
    for (const other of others) expect(Math.abs(other - (first ?? 0))).toBeLessThanOrEqual(1);
  }
});
