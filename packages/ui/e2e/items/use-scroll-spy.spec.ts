import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-scroll-spy");

const active = (page: Page) => page.getByRole("status");
const topOf = (page: Page, id: string) =>
  page.evaluate((id) => document.getElementById(id)?.getBoundingClientRect().top ?? 0, id);

/** Notes each section the mark goes through from now on. */
const record = (page: Page) =>
  page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const output = document.querySelector("output") as HTMLElement;
    new MutationObserver(() => seen.push(output.textContent ?? "")).observe(output, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  });
const recorded = (page: Page) =>
  page.evaluate(() => (window as unknown as { seen: string[] }).seen);

test("each section has its turn on the way down @engines", async ({ page }) => {
  await open(page, "LongPage");
  await expect(active(page)).toHaveText("null");
  await record(page);
  await page.evaluate(async () => {
    const root = document.documentElement;
    for (let top = 0; top <= root.scrollHeight - root.clientHeight; top += 30) {
      root.scrollTop = top;
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    root.scrollTop = root.scrollHeight;
  });
  await expect(active(page)).toHaveText("six");
  expect(await recorded(page)).toEqual(["one", "two", "three", "four", "five", "six"]);
});

test("goTo glides below the header, and the mark doesn't run along @engines", async ({ page }) => {
  await open(page, "LongPage");
  await record(page);
  await page.getByRole("button", { name: "Go three" }).click();
  await expect.poll(async () => Math.round(await topOf(page, "three"))).toBe(120);
  await expect(page.getByRole("region", { name: "three" })).toBeFocused();
  await page.waitForTimeout(500);
  expect(await recorded(page)).toEqual(["three"]);
  expect(page.url()).toMatch(/#three$/);

  // One that can't reach the top stays marked too, until the reader scrolls on.
  await page.getByRole("button", { name: "Go four" }).click();
  await expect
    .poll(() => page.evaluate(() => innerHeight + scrollY - document.documentElement.scrollHeight))
    .toBeGreaterThan(-1);
  await page.waitForTimeout(500);
  expect(await recorded(page)).toEqual(["three", "four"]);
  await page.evaluate(() => scrollBy({ top: -200, behavior: "instant" }));
  await expect(active(page)).not.toHaveText("four");
});

test("a plain link and an address with a hash mark their section @engines", async ({ page }) => {
  await open(page, "LongPage");
  await page.getByRole("link", { name: "Section five" }).click();
  await page.waitForTimeout(600);
  await expect(active(page)).toHaveText("five");
  await page.getByRole("link", { name: "Section one" }).click();
  await expect(active(page)).toHaveText("one");
  await page.getByRole("link", { name: "Section four" }).click();
  await expect(active(page)).toHaveText("four");
  await page.reload();
  await expect(active(page)).toHaveText("four");
});

test("a reader who turns back on the way takes over", async ({ page }) => {
  await open(page, "LongPage");
  await page.getByRole("button", { name: "Go six" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(active(page)).toHaveText("null");
});

test("moves a box, and not the page around it @engines", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Box");
  await page.getByRole("button", { name: "Go two" }).click();
  const box = page.getByTestId("box");
  expect(await box.evaluate((el) => el.scrollTop)).toBe(880);
  await expect(active(page)).toHaveText("two");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // Where the page stands makes no difference.
  await page.evaluate(() => scrollTo(0, 60));
  await box.evaluate((el) => el.scrollTo(0, 860));
  await expect(active(page)).toHaveText("one");
});
