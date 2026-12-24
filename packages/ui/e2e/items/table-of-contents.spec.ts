import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("table-of-contents");

const current = (page: Page) => page.locator("nav a[aria-current=location]");
const scrollTo = (page: Page, top: number) =>
  page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), top);

test("the last short section has its turn, and the list follows without moving the page", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await open(page, "Long");
  await scrollTo(page, 5100);
  await expect(current(page)).toHaveText("Part 11");
  await expect(current(page)).toBeInViewport();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBe(5100);
  await scrollTo(page, 99_999);
  await expect(current(page)).toHaveText("Part 24");
  await expect(current(page)).toBeInViewport();
  expect(await page.getByTestId("list").evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  // The light lies beside it, and the line above says that all is read.
  const beside = () =>
    page.evaluate(() => {
      const [light, link] = ["[data-slot=table-of-contents-light]", "[aria-current=location]"].map(
        (selector) => document.querySelector(selector)?.getBoundingClientRect(),
      );
      return Math.abs((light?.top ?? 0) - (link?.top ?? 999));
    });
  await expect.poll(beside).toBeLessThan(1);
  await expect
    .poll(() =>
      page.getByTestId("progress").evaluate((el) => {
        const line = el.firstElementChild as Element;
        return line.getBoundingClientRect().width / el.getBoundingClientRect().width;
      }),
    )
    .toBeCloseTo(1, 2);
});

test("a click marks only its target", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 1200 });
  await open(page, "Long");
  await page.evaluate(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    new MutationObserver(() => {
      const name = document.querySelector("nav a[aria-current=location]")?.textContent;
      if (name) seen.add(name);
    }).observe(document.querySelector("nav") as Element, { attributes: true, subtree: true });
  });
  await scrollTo(page, 0);
  await page.getByRole("link", { name: "Part 9", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Part 9", exact: true })).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(4000);
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);
  expect(seen.filter((name) => name !== "Part 1")).toEqual(["Part 9"]);
});

test("the bar sticks, unfolds over the text, and doesn't cover what it leads to", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await open(page, "Bar");
  await scrollTo(page, 1600);
  const bar = page.getByRole("button", { name: "On this page" });
  await expect(bar).toContainText("Part 4");
  expect((await bar.boundingBox())?.y).toBe(0);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await bar.click();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  // The long list opens at the entry one is reading.
  await expect(current(page)).toBeInViewport();
  await page.getByRole("link", { name: "Part 6", exact: true }).click();
  await expect(bar).toHaveAttribute("aria-expanded", "false");
  await expect(bar).toContainText("Part 6");
  const heading = page.getByRole("heading", { name: "Part 6", exact: true });
  await expect.poll(async () => Math.round((await heading.boundingBox())?.y ?? 0)).toBe(52);

  // A window that has become wide has the list beside the text, and no bar.
  await bar.click();
  await page.setViewportSize({ width: 1200, height: 600 });
  await expect(bar).toBeHidden();
  await expect(page.getByRole("link", { name: "Part 6", exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.scrollPaddingTop))
    .toBe("");
});

test("collects what is shown, and again when that changes", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Collected");
  const links = page.locator("nav a");
  await expect(links).toHaveText(["Setup", "Setup"]);
  expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual([
    "#setup",
    "#setup-2",
  ]);
  await page.getByText("More").click();
  await expect(links).toHaveText(["Setup", "Setup", "Hidden"]);
  await page.getByRole("button", { name: "Add" }).click();
  await expect(links).toHaveText(["Setup", "Setup", "Hidden", "Later"]);
});
