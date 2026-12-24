import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("screen-parts");

test.use({ viewport: { width: 1280, height: 800 } });

test("keeps the header and the toolbar in their place in every state", async ({ page }) => {
  await open(page, "States");
  const search = page.getByRole("searchbox", { name: "Search deliveries" });
  const before = await search.boundingBox();
  const states = {
    refreshing: page.getByText("D-2041"),
    empty: page.getByRole("heading", { name: "No deliveries yet" }),
    noMatches: page.getByRole("heading", { name: "No delivery matches" }),
    loading: page.locator("[data-slot=screen-skeleton]"),
    error: page.getByRole("heading", { name: "Deliveries could not be loaded" }),
  };
  for (const [name, seen] of Object.entries(states)) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(seen).toBeVisible();
    expect(await search.boundingBox()).toEqual(before);
    await search.fill("harbour");
    await expect(search).toHaveValue("harbour");
  }
});

test("Try again brings the content, with the focus in front of it", async ({ page }) => {
  await open(page, "States");
  // From something new that failed: over old content there would only be a line.
  await page.getByRole("button", { name: "loading" }).click();
  await page.getByRole("button", { name: "error" }).click();
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("D-2041")).toBeVisible();
  await expect(page.locator("[data-slot=load-state]")).toBeFocused();
});

test("has the widths it promises, by its own room", async ({ page }) => {
  await open(page, "Draft");
  const field = page.getByRole("textbox", { name: "Name" });
  expect((await field.boundingBox())?.width).toBe(768);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await field.boundingBox()).toMatchObject({ x: 16, width: 288 });
});

test("offers what was typed last time, and goes on where it stopped", async ({ page }) => {
  // A page of its own address, as the store needs one that lasts over a reload.
  await open(page, "Draft");
  await expect(page.locator("[data-slot=draft-notice]")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Name" }).fill("Ada Berg");
  await expect(page.getByText("Kept on this device")).toBeVisible();
  await open(page, "Draft");
  await expect(page.locator("[data-slot=draft-notice]")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("");
  await expect(page.locator("body")).toBeFocused();
  await page.getByRole("button", { name: "Continue with the draft" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Berg");
  await expect(page.getByRole("textbox", { name: "Street" })).toBeFocused();
});
