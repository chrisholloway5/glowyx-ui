import { expect, type Locator, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { itemPage } from "./page.js";

const { open } = itemPage("request-builder");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const address = (page: Page) => page.getByRole("textbox", { name: "Address" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: RegExp) => page.getByRole("tab", { name });
const sent = async (page: Page) => JSON.parse((await page.locator("#sent").textContent()) ?? "[]");
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });
const url = "https://api.example.com/v1/orders";
const isWider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test("sends, stops and sends again with the focus on one button", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Whole");
  await button(page, "Send POST /v1/orders").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Stop POST /v1/orders")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Send POST /v1/orders")).toBeFocused();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(button(page, "Stop POST /v1/orders")).toBeFocused();
  await button(page, "Answer").click();
  await expect(button(page, "Send POST /v1/orders")).toBeVisible();
  const all = await sent(page);
  expect(all).toHaveLength(2);
  expect(all[1]).toMatchObject({ method: "POST", url: `${url}?status=open` });
});

test("two quick clicks send once and stop nothing", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Whole");
  await button(page, "Send POST /v1/orders").dblclick();
  await expect(button(page, "Stop POST /v1/orders")).toBeVisible();
  expect(await sent(page)).toHaveLength(1);
});

test("goes by Ctrl+Enter out of the body, which gets no new line by it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Whole");
  await tab(page, /^Body/).click();
  await page.getByRole("textbox", { name: "JSON" }).click();
  await page.keyboard.press("Control+Enter");
  await expect(button(page, "Stop POST /v1/orders")).toBeVisible();
  const [request] = await sent(page);
  expect(request.body).toBe('{\n  "table": 4\n}');
});

test("typing parameters keeps the focus and the caret in the address", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Whole");
  await address(page).click();
  await page.keyboard.press("End");
  await page.keyboard.type("&tag=a&tag=b c");
  await expect(address(page)).toBeFocused();
  await expect(address(page)).toHaveValue(`${url}?status=open&tag=a&tag=b c`);
  // In the middle of it, too.
  await page.keyboard.press("Home");
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.type("my");
  await expect(address(page)).toHaveValue(/^https:\/\/myapi\.example/);
  await expect(page.getByLabel("Value of tag").last()).toHaveValue("b c");
  // One that is switched off is still there, and comes back into the address.
  await page.getByRole("checkbox", { name: "Use page" }).click();
  await expect(address(page)).toHaveValue(/status=open&page=2&tag=a/);
});

test("doesn't load the page again before the script is there, and keeps what was typed", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Whole", { hydrate: 1500 });
  const before = page.url();
  await address(page).fill(`${url}/7?token=early`);
  await address(page).press("Enter");
  await button(page, "Send POST /v1/orders").click();
  expect(page.url()).toBe(before);
  await awake(page);
  await expect(address(page)).toHaveValue(`${url}/7?token=early`);
  await expect(button(page, "Send POST /v1/orders/7")).toBeVisible();
  await expect(page.getByLabel("Value of token")).toHaveValue("early");
  expect(page.url()).toBe(before);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`fits a phone with long words in every tab, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "Hard", { dir, host: "reset" });
    expect(await isWider(page)).toBe(false);
    // Enough of the address to write in.
    expect((await box(address(page))).width).toBeGreaterThan(150);
    // It runs from the left in every language, and its method stands at the start of the line.
    await expect(address(page)).toHaveCSS("direction", "ltr");
    for (const name of [/^Parameters/, /^Authorization/, /^Headers/, /^Body/]) {
      const own = tab(page, name);
      if (await own.isVisible()) await own.click();
      else {
        await page.getByRole("button", { name: /more/i }).click();
        await page
          .getByRole("menuitemradio", { name })
          .or(page.getByRole("menuitem", { name }))
          .click();
      }
      // The one before fades out beside it for a moment.
      await expect(page.getByRole("tabpanel")).toHaveCount(1);
      await expect(page.getByRole("tabpanel")).toBeVisible();
      expect(await isWider(page), String(name)).toBe(false);
    }
  });
}

test("stands in one line where there is room", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await open(page, "Whole");
  const [method, field, send] = await Promise.all([
    box(page.locator("[data-slot=request-builder-target] [data-slot=native-select]")),
    box(address(page)),
    box(button(page, "Send POST /v1/orders")),
  ]);
  expect([method, field].map(({ y }) => Math.round(y))).toEqual(Array(2).fill(Math.round(send.y)));
  expect([method, field].map(({ height }) => height)).toEqual(Array(2).fill(send.height));
});

withClipboard(
  "copies without secrets, and with them when somebody asks",
  async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "The others let no test read the clipboard.");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "Whole");
    await button(page, "Copy as cURL").click();
    await expect(page.getByText("Copied without X-Api-Key and Authorization.")).toBeVisible();
    const read = () => page.evaluate(() => navigator.clipboard.readText());
    expect(await read()).toContain("--header 'X-Api-Key: <secret>'");
    expect(await read()).not.toContain("hush");
    await button(page, "Copy with secrets").click();
    await expect.poll(read).toContain("Bearer hush-2");
  },
);

test("says why a browser refuses a request without its secrets", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Refused");
  for (const path of ["/a", "/b"]) {
    await button(page, `Send GET ${path}`).click();
  }
  const alerts = page.getByRole("alert");
  await expect(alerts).toHaveCount(2);
  for (const alert of await alerts.all()) {
    await expect(alert).toHaveText(/\w{3}/);
    await expect(alert).not.toContainText("hush");
  }
  expect(await page.evaluate(() => document.body.textContent)).not.toContain("hush");
});

test("shows no secret in the page", async ({ page }) => {
  await open(page, "Whole", { hydrate: "never" });
  const text = await page.evaluate(() => document.body.textContent);
  expect(text).not.toContain("hush");
  // Nor in the address of the page, a store or a cookie.
  await open(page, "Whole");
  await button(page, "Send POST /v1/orders").click();
  await expect(button(page, "Stop POST /v1/orders")).toBeVisible();
  const kept = await page.evaluate(() =>
    [location.href, JSON.stringify({ ...localStorage, ...sessionStorage }), document.cookie].join(),
  );
  expect(kept).not.toContain("hush");
});
