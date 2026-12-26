import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, type Route, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-web-font");
const engines = { tag: "@engines" };
const body = readFileSync(
  join(import.meta.dirname, "../../../../apps/docs/src/fonts/archivo.woff2"),
);
const answer = (route: Route) => route.fulfill({ contentType: "font/woff2", body });

/** Holds back every font until it is let go. */
async function hold(page: Page) {
  const held: Route[] = [];
  await page.route("**/fonts/**", (route) => {
    held.push(route);
  });
  return held;
}
const line = (page: Page, family: string) => page.locator(`[data-line="${family}"]`);
const widthOf = async (page: Page, family: string) =>
  (await line(page, family).first().boundingBox())?.width ?? 0;

test(
  "two that need a font ask for it once, and show the fallback until then",
  engines,
  async ({ page }) => {
    const held = await hold(page);
    await open(page, "Twice");
    await expect.poll(() => held.length).toBe(1);
    await expect(line(page, "Quay").first()).toHaveAttribute("data-status", "loading");
    const before = await widthOf(page, "Quay");
    expect(before).toBeGreaterThan(0);
    await answer(held[0] as Route);
    for (const each of await line(page, "Quay").all())
      await expect(each).toHaveAttribute("data-status", "ready");
    expect(await widthOf(page, "Quay")).not.toBe(before);
    expect(held).toHaveLength(1);
  },
);

test("at most four fonts are on their way at a time", engines, async ({ page }) => {
  const held = await hold(page);
  await open(page, "Eight");
  await expect.poll(() => held.length).toBe(4);
  await answer(held[0] as Route);
  await answer(held[1] as Route);
  await expect.poll(() => held.length).toBe(6);
  await expect(page.locator("[data-status=ready]")).toHaveCount(2);
});

test("a font that isn't there leaves the fallback, and is asked for again", async ({ page }) => {
  await page.route("**/fonts/**", answer);
  await open(page, "Later");
  await expect(line(page, "Story")).toHaveAttribute("data-status", "idle");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(line(page, "Story")).toHaveAttribute("data-status", "error");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(line(page, "Story")).toHaveAttribute("data-status", "ready");
});
