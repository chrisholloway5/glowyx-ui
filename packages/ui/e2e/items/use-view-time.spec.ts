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
  await page.getByText("The piece").scrollIntoViewIfNeeded();
  const drawn = await seconds.evaluate(async (output) => {
    const drawn: string[] = [];
    const watch = new MutationObserver(() => drawn.push(output.textContent ?? ""));
    watch.observe(output, { childList: true, characterData: true, subtree: true });
    while (drawn.length < 4) await new Promise((done) => setTimeout(done, 50));
    return drawn;
  });
  // None is left out, although no clock of a browser is exact.
  expect(drawn).toEqual(["1", "2", "3", "4"]);
  // Another page of the site: nothing of the first one runs after this.
  await page.route("**/another-page", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Another</title>" }),
  );
  await page.goto("http://127.0.0.1:4320/another-page");
  const told = Number(await page.evaluate(() => sessionStorage.getItem("seen")));
  expect(told).toBeGreaterThan(4000);
  expect(told).toBeLessThan(9000);
});
