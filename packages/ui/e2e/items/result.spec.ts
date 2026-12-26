import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("result");

/** Presses a button, and counts the parts of the mark that move because of it. */
const movedBy = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const buttons = Array.from(document.querySelectorAll("button"));
    buttons.find((button) => button.textContent === name)?.click();
    await new Promise(requestAnimationFrame);
    return document.getAnimations().filter((animation) => {
      const target = (animation.effect as KeyframeEffect).target as HTMLElement;
      return target.dataset.slot?.startsWith("result-mark");
    }).length;
  }, name);

test.use({ viewport: { width: 320, height: 480 } });

test("the title takes the focus and the page stays where it is", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Sent");
  await page.evaluate(() => window.scrollTo(0, 300));
  await movedBy(page, "Send");
  await expect(page.getByRole("heading", { name: "Success: Sent" })).toBeFocused();
  // The title is above what is seen now, and the browser would have gone up to it.
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test("a result of which nothing would be in sight is brought into the window", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "SentFromFarBelow");
  await page.evaluate(() => window.scrollTo(0, 3000));
  await movedBy(page, "Send");
  const title = page.getByRole("heading", { name: "Success: Sent" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport({ ratio: 1 });
});

test("the mark draws itself once", async ({ page }) => {
  await open(page, "Sent");
  expect(await movedBy(page, "Send")).toBeGreaterThan(0);
  await page.waitForFunction(() => document.getAnimations().length === 0);
  expect(await movedBy(page, "Again")).toBe(0);
});

test("a long id wraps, and one click marks all of it", async ({ page }) => {
  await open(page, "Sent");
  await movedBy(page, "Send");
  const id = page.locator("code");
  const wide = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await wide()).toBeLessThanOrEqual(0);
  await id.click();
  const marked = await page.evaluate(() => getSelection()?.toString());
  expect(marked?.trim()).toBe(await id.textContent());
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the mark is there at once", async ({ page }) => {
    await open(page, "Sent");
    expect(await movedBy(page, "Send")).toBe(0);
  });
});
