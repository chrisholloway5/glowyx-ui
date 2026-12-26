import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "site-header-docs", show: "block" };
const old = { path: "/docs/2/write-together" };

test("says at every width that the version is old, and leads out of it", async ({ page }) => {
  await openPiece(page, show, { props: old });
  const header = page.locator("header");
  for (const width of [320, 390, 767, 768, 1023, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 700 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide, `${width}`).toBe(0);
    await expect(header.getByRole("button", { name: /^Version 2\.8/ })).toBeVisible();
    await expect(header.getByText("Security fixes until March 2027")).toBeVisible();
    await expect(header.getByRole("link", { name: "This page in 3.2" })).toHaveAttribute(
      "href",
      "/docs/write-together",
    );
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    // The parts are in the bar or in the sheet.
    const inBar = await header.getByRole("link", { name: "Changelog" }).isVisible();
    expect(inBar || (await header.getByRole("button", { name: "Menu" }).isVisible())).toBe(true);
    expect((await header.boundingBox())?.height, `${width}`).toBeLessThan(width < 768 ? 112 : 96);
  }
});

test("shows the keys of the search at its far end, from right to left too", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  for (const dir of [undefined, "rtl"] as const) {
    await openPiece(page, show, dir ? { dir } : {});
    const button = page.locator("header").getByRole("button", { name: "Search" });
    const field = await button.boundingBox();
    const key = await button.locator("kbd").first().boundingBox();
    if (!field || !key) throw new Error("not drawn");
    const middle = key.x + key.width / 2 - field.x;
    expect(dir === "rtl" ? middle : field.width - middle, dir ?? "ltr").toBeLessThan(80);
  }
});

test("keeps the page when the version changes, by keys alone", async ({ page }) => {
  await openPiece(page, show);
  const button = page.getByRole("button", { name: /^Version 3\.2/ });
  await button.focus();
  await page.keyboard.press("Enter");
  const older = page.getByRole("menuitem", { name: /^2\.8/ });
  await expect(older).toHaveAttribute("href", "/docs/2/write-together");
  await expect(page.getByRole("menuitem", { name: /^1\.9/ })).toContainText("Without this page");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("opens the search with the keys, finds a heading and gives the focus back", async ({
  page,
}) => {
  await openPiece(page, show);
  const button = page.getByRole("button", { name: "Search" });
  await button.focus();
  await page.keyboard.press("ControlOrMeta+k");
  const field = page.getByRole("combobox");
  await expect(field).toBeFocused();
  await page.keyboard.type("breaks off");
  const first = page.getByRole("option").first();
  await expect(first).toContainText("When the connection breaks off");
  await expect(first).toHaveAttribute("href", /\/docs\/write-together#/);
  await expect(page.getByRole("link", { name: /All results/ })).toHaveAttribute(
    "href",
    "/search?q=breaks%20off",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("leaves the slash to people who write", async ({ page }) => {
  await openPiece(page, show, { props: { slash: true } });
  await page.evaluate(() => {
    const field = document.createElement("input");
    field.id = "own";
    document.body.append(field);
  });
  await page.locator("#own").focus();
  await page.keyboard.type("a/b");
  await expect(page.locator("#own")).toHaveValue("a/b");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator("#own").blur();
  await page.keyboard.press("/");
  await expect(page.getByRole("combobox")).toBeFocused();
  await expect(page.getByRole("combobox")).toHaveValue("");
});

test("says that the words didn't come, and asks again", async ({ page }) => {
  const versions = [{ id: "3.2", folder: "/docs", pages: ["start"], index: "/words.json" }];
  await openPiece(page, show, { props: { versions } });
  let asked = 0;
  await page.route("**/words.json", (route) => {
    asked += 1;
    return asked === 1
      ? route.fulfill({ status: 503, body: "" })
      : route.fulfill({ json: [{ title: "Links that stay", href: "/docs/links" }] });
  });
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("combobox").fill("stay");
  await expect(page.getByRole("option")).toHaveCount(1);
  expect(asked).toBe(2);
});

test("has the parts, the versions and the search as links where no script runs", async ({
  page,
  browser,
}) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show, { props: old });
    const still = await withoutScripts(browser, page);
    const header = still.locator("header");
    await expect(header.getByRole("button")).toHaveCount(0);
    for (const name of ["Guide", "Changelog", "Version 1.9", "Search"]) {
      await expect(header.getByRole("link", { name }), name).toBeVisible();
    }
    await expect(header.getByRole("link", { name: "Source code" }).last()).toBeVisible();
    const wide = await still.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide).toBe(0);
    await still.context().close();
  }
});
