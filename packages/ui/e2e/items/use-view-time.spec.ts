import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-view-time");

test("counts second by second in sight, and tells the time as the page is left @engines", async ({
  page,
}) => {
  await open(page, "Page");
  const seconds = page.locator("output");
  await page.waitForTimeout(1200);
  await expect(seconds).toHaveText("0");
  // Watches from before the piece is in sight: a slow computer needs a second to begin with it.
  await seconds.evaluate((output) => {
    const drawn: string[] = [];
    Object.assign(window, { drawn });
    const watch = new MutationObserver(() => drawn.push(output.textContent ?? ""));
    watch.observe(output, { childList: true, characterData: true, subtree: true });
  });
  await page.getByText("The piece").scrollIntoViewIfNeeded();
  const drawn = () => page.evaluate(() => (window as unknown as { drawn: string[] }).drawn);
  await expect
    .poll(async () => (await drawn()).length, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(4);
  // None is left out, although no clock of a browser is exact.
  expect((await drawn()).slice(0, 4)).toEqual(["1", "2", "3", "4"]);
  // Another page of the site: nothing of the first one runs after this.
  await page.route("**/another-page", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Another</title>" }),
  );
  await page.goto("http://127.0.0.1:4320/another-page");
  const told = Number(await page.evaluate(() => sessionStorage.getItem("seen")));
  expect(told).toBeGreaterThan(4000);
  expect(told).toBeLessThan(9000);
});
