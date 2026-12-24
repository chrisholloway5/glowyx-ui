import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-address-state");

const state = (page: Page) => page.getByRole("status");
const search = (page: Page) => page.evaluate(() => location.search);

test("Back, Forward and a reload bring the state back @engines", async ({ page }) => {
  await open(page, "List");
  await page.getByRole("button", { name: "Next page" }).click();
  await page.getByLabel("Search").pressSequentially("oak");
  await expect(state(page)).toHaveText("oak list 1");
  // Within the 300 ms: what was typed has to be in the entry that Back returns to.
  await page.getByRole("button", { name: "Map" }).click();
  await expect(state(page)).toHaveText("oak map 1");
  expect(await search(page)).toBe("?q=oak&tab=map");

  await page.goBack();
  await expect(state(page)).toHaveText("oak list 1");
  await page.goForward();
  await expect(state(page)).toHaveText("oak map 1");

  // The page is served at its bare address only, so the one with the query gets the same.
  const body = await page.evaluate(() => fetch(location.pathname).then((answer) => answer.text()));
  await page.route(
    (url) => url.search !== "",
    (route) => route.fulfill({ contentType: "text/html", body }),
  );
  await page.reload();
  await expect(state(page)).toHaveText("oak map 1");
});

test("typing keeps the caret and the focus, and writes once", async ({ page }) => {
  await open(page, "List");
  const field = page.getByLabel("Search");
  await field.fill("ok");
  await expect.poll(() => search(page)).toBe("?q=ok");
  const before = await page.evaluate(() => history.length);
  await field.press("ArrowLeft");
  await field.pressSequentially("a long ");
  await expect(field).toHaveValue("oa long k");
  await expect.poll(() => search(page)).toBe("?q=oa+long+k");
  await expect(field).toBeFocused();
  expect(await page.evaluate(() => history.length)).toBe(before);
});

test("a link that changes only the query is followed", async ({ page }) => {
  await open(page, "List");
  test.skip(!(await page.evaluate(() => "navigation" in window)), "Without the Navigation API");
  await page.getByRole("link", { name: "Elm" }).click();
  await expect(state(page)).toHaveText("elm list 1");
  await page.goBack();
  await expect(state(page)).toHaveText("all list 1");
});

test("a change shows while a slow router is on its way, and stays", async ({ page }) => {
  await open(page, "Router");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(state(page)).toHaveText("2");
  expect(await search(page)).toBe("");
  await expect.poll(() => search(page)).toBe("?page=2");
  await expect(state(page)).toHaveText("2");
  await page.goBack();
  await expect(state(page)).toHaveText("1");
});
