import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/use-wake-lock.fixture");

/** Browsers have a wake lock on https only. */
async function open(page: Page, address: string): Promise<void> {
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await render(page);
}

test("holds a real lock, and says so when the browser refuses", async ({
  page,
  context,
  browserName,
}) => {
  await open(page, "https://glowyx.test/");
  const keep = page.getByRole("button");
  const says = expect(page.getByRole("status"));
  await says.toHaveText("supported true, active false, no error");
  // Only Chromium has a permission for it. The others hold the lock at the first press.
  if (browserName === "chromium") {
    await keep.click();
    await says.toHaveText("supported true, active false, NotAllowedError");
    await keep.click();
    await context.grantPermissions(["screen-wake-lock"]);
  }
  await keep.click();
  await says.toHaveText("supported true, active true, no error");
  await keep.click();
  await says.toHaveText("supported true, active false, no error");
});

test("does nothing on a page without https", async ({ page }) => {
  await open(page, "http://glowyx.test/");
  await page.getByRole("button").click();
  await expect(page.getByRole("status")).toHaveText("supported false, active false, no error");
});
