import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/series-picker.fixture");

test("walks a long list from the search and empties it before it closes", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Series: 1 chosen" });
  await button.click();
  const search = page.getByRole("combobox", { name: "Find a series" });
  await expect(search).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("PageDown");
  await expect(page.getByRole("option", { name: "Series 41" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Series 41" })).toBeVisible();
  await search.fill("499");
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
  await expect(page.getByRole("button", { name: "Series: 2 chosen" })).toBeFocused();
});

test("a press on an option leaves the focus in the search", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Series: 1 chosen" }).click();
  const search = page.getByRole("combobox", { name: "Find a series" });
  await expect(search).toBeFocused();
  await page.getByRole("option", { name: "Series 3", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove Series 3" })).toBeVisible();
  await expect(search).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Series 4" })).toBeVisible();
});

test("a group stays the same element while its lines scroll", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Series: 1 chosen" }).click();
  const group = page.getByRole("group", { name: "First half" });
  await group.evaluate((element) => element.setAttribute("data-same", ""));
  const search = page.getByRole("combobox", { name: "Find a series" });
  await expect(search).toBeFocused();
  for (let i = 0; i < 8; i++) await page.keyboard.press("PageDown");
  await expect(page.getByRole("option", { name: "Series 81" })).toBeInViewport();
  await expect(page.getByRole("option", { name: "Series 1", exact: true })).toHaveCount(0);
  await expect(group).toHaveAttribute("data-same", "");
});

test("an option that can't be chosen looks so in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  await page.getByRole("button", { name: "At most two" }).click();
  await page.getByRole("button", { name: /^Series: 1 chosen/ }).click();
  const ink = (name: string) =>
    page
      .getByRole("option", { name })
      .first()
      .evaluate((element) => getComputedStyle(element).color);
  await page.getByRole("option", { name: "Series 3" }).first().click();
  await expect(page.getByRole("option", { name: "Series 4" }).first()).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(await ink("Series 4")).not.toBe(await ink("Series 3"));
});

test("the option that the search names stays in the page when the mouse scrolls away", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Series: 1 chosen" }).click();
  const search = page.getByRole("combobox", { name: "Find a series" });
  await expect(search).toBeFocused();
  for (let i = 0; i < 3; i++) await page.keyboard.press("PageDown");
  const active = page.getByRole("option", { name: "Series 31", exact: true });
  await expect(active).toBeInViewport();
  const list = page.getByRole("listbox", { name: "Series" });
  await list.evaluate((box) => box.scrollTo(0, 9000));
  await expect(page.getByRole("option", { name: "Series 285", exact: true })).toBeAttached();
  await expect(active).toHaveCount(1);
  await expect(search).toHaveAttribute(
    "aria-activedescendant",
    (await active.getAttribute("id")) ?? "",
  );
  // The keys go on from there, and bring the list back.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Series 32", exact: true })).toBeInViewport();
});
