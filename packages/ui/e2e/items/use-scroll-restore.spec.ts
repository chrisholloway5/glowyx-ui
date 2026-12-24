import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-scroll-restore");

test.beforeEach(async ({ page }) => {
  await page.goto("about:blank");
  const known = await page.evaluate(() => "navigation" in window);
  test.skip(!known, "This browser has no key for a visit");
});

const top = (page: Page) => page.getByRole("main").evaluate((el) => Math.round(el.scrollTop));
const scroll = async (page: Page, to: number) => {
  await page
    .getByRole("main")
    .evaluate((el, to) => el.scrollTo({ top: to, behavior: "instant" }), to);
  // The hook hears of it in the next frame.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
};

for (const scene of ["App", "Late"]) {
  test(`${scene}: Back and a reload restore, a new link starts at the top @engines`, async ({
    page,
  }) => {
    await open(page, scene);
    await expect(page.getByText("inbox 40")).toBeAttached();
    await scroll(page, 700);
    await page.getByRole("button", { name: "Letter" }).click();
    await expect(page.getByText("letter 40")).toBeAttached();
    expect(await top(page)).toBe(0);
    await scroll(page, 250);
    await page.goBack();
    await expect(page.getByText("inbox 40")).toBeAttached();
    await expect.poll(() => top(page)).toBe(700);
    await page.goForward();
    await expect(page.getByText("letter 40")).toBeAttached();
    await expect.poll(() => top(page)).toBe(250);
    await page.goBack();
    await expect.poll(() => top(page)).toBe(700);
    await page.reload();
    await expect(page.getByText("inbox 40")).toBeAttached();
    await expect.poll(() => top(page)).toBe(700);
  });
}

test("gives way to a reader who scrolls while it waits", async ({ page }) => {
  await open(page, "App");
  await expect(page.getByText("inbox 40")).toBeAttached();
  await scroll(page, 700);
  await page.reload();
  await expect.poll(() => top(page)).toBe(700);
  await page.getByRole("main").hover();
  await page.mouse.wheel(0, -300);
  await expect.poll(() => top(page)).toBe(400);
  // Content that comes now doesn't take the reader back.
  await page.getByRole("main").evaluate((el) => el.append("One more"));
  await page.waitForTimeout(200);
  expect(await top(page)).toBe(400);
});
