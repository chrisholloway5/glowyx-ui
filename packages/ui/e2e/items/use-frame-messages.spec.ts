import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-frame-messages");

/** Pages of other sites: each answers what it hears, and says whose page it takes the other for. */
async function serve(page: Page) {
  const body = `<!doctype html><title>Other</title><script>
    addEventListener("message", ({ data, source, origin }) => source.postMessage("answer to " + data, origin));
  </script>`;
  await page.route(/https:\/\/(pay|evil)\.example\.com\//, async (route) => {
    if (route.request().url().endsWith("/slow")) await new Promise((done) => setTimeout(done, 400));
    await route.fulfill({ contentType: "text/html", body });
  });
}

for (const hydrate of ["now", 900] as const) {
  const when = hydrate === "now" ? "that still loads" : "that has loaded before React is awake";
  test(`talks with a page of another site ${when} @engines`, async ({ page }) => {
    await serve(page);
    await open(page, "Page", { hydrate });
    const said = expect(page.locator("output"));
    // In StrictMode effects run twice, so it is asked twice.
    await said.toHaveText(/^answer to from an effect(, answer to from an effect)?$/);
    await page.getByRole("button", { name: "Send" }).click();
    await said.toHaveText(/answer to from a press$/);
  });
}

test("hears a frame no more that has gone to another site, and gives it nothing @engines", async ({
  page,
}) => {
  await serve(page);
  await open(page, "Page");
  const said = expect(page.locator("output"));
  await said.toHaveText(/answer/);
  const before = await page.locator("output").textContent();
  // Browsers write into the console that the message was for somebody else.
  page.removeAllListeners("console");
  const loaded = page.waitForResponse("https://evil.example.com/");
  await page.getByRole("button", { name: "Elsewhere" }).click();
  await loaded;
  const evil = page.frame({ url: "https://evil.example.com/" });
  await evil?.waitForLoadState();
  await evil?.evaluate(() => parent.postMessage("I am the bank", "*"));
  await page.getByRole("button", { name: "Send" }).click();
  await page.waitForTimeout(200);
  await said.toHaveText(before ?? "");
});

test("waits for a frame that loads only when it comes near @engines", async ({ page }) => {
  await serve(page);
  await open(page, "Lazy");
  await page.waitForLoadState("load");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).toHaveText("");
  await page.locator("iframe").scrollIntoViewIfNeeded();
  await expect(page.locator("output")).toHaveText("answer to early");
});
