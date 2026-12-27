import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "table-screen", show: "block" };
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const box = (page: Page, id: string) => page.getByRole("checkbox", { name: `Tick ${id}` });
const view = (page: Page, name: RegExp) => page.getByRole("radio", { name });
const numbers = (page: Page) => page.getByRole("rowheader").allTextContents();
const asked = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);

test("the address keeps the search, the view and the page, for Back and for a new visit", async ({
  page,
}) => {
  await openPiece(page, show);
  const first = await numbers(page);
  expect(first).toHaveLength(25);
  await button(page, "Page 2").click();
  await expect(page.getByText("26 to 50 of 10,480")).toBeVisible();
  await expect.poll(() => numbers(page)).not.toContain(first[0]);
  await view(page, /^Late/).click();
  await expect(page.getByText("14 deliveries", { exact: true })).toBeVisible();
  await expect.poll(() => asked(page, "view")).toBe("late");
  expect(asked(page, "page")).toBeNull();
  await page.getByRole("searchbox").fill("barn");
  await expect.poll(() => asked(page, "q")).toBe("barn");
  await expect(page.getByRole("rowheader")).not.toHaveCount(14);
  const found = await numbers(page);

  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("barn");
  await expect.poll(() => numbers(page)).toEqual(found);
  // The letters of the search are no steps of their own.
  await page.goBack();
  await expect(page.getByText("26 to 50 of 10,480")).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.goBack();
  await expect.poll(() => numbers(page)).toEqual(first);
});

test("ticks go along to other pages, and Undo puts each row back in its place", async ({
  page,
}) => {
  await openPiece(page, show);
  const before = await numbers(page);
  await box(page, "D-30480").click();
  await button(page, "Page 2").click();
  await expect(box(page, "D-30450")).toBeVisible();
  await box(page, "D-30450").click();
  await expect(page.getByText("1 not on this page")).toBeVisible();
  await button(page, "Delete").click();
  await expect(page.getByText("2 deliveries deleted", { exact: true }).last()).toBeVisible();
  await expect(page.getByText("10,478 deliveries", { exact: true })).toBeVisible();
  await button(page, "Undo").click();
  await expect(page.getByText("2 deliveries are as before", { exact: true }).last()).toBeVisible();
  await button(page, "Page 1").click();
  await expect.poll(() => numbers(page)).toEqual(before);
});

test("all that match are counted anew and asked about before they are changed", async ({
  page,
}) => {
  await openPiece(page, show);
  await view(page, /^Failed/).click();
  await expect(page.getByText("255 deliveries", { exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: "Tick all on this page" }).click();
  await button(page, "Tick all 255 that match").click();
  await button(page, "Mark as").click();
  await page.getByRole("menuitem", { name: "Delivered" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Mark 255 deliveries as Delivered?" });
  await dialog.getByRole("button", { name: "Mark", exact: true }).click();
  await expect(page.getByText("255 deliveries are now: Delivered").last()).toBeVisible();
  await expect(page.getByText("No delivery is like that").last()).toBeVisible();
});

test("the keyboard alone changes a row, and the focus isn't lost with the row", async ({
  page,
}) => {
  await openPiece(page, show);
  const menu = button(page, "Actions for D-30478");
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Open" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveCount(0);
  const strip = page.locator("[data-slot=table-screen-strip]");
  await expect(strip).toBeFocused();
  await expect(strip).toHaveText(/^1 delivery deleted/);
  await button(page, "Undo").focus();
  await page.keyboard.press("Enter");
  await expect(strip).toBeFocused();
  await expect(strip).toHaveText(/^1 delivery is as before/);
  await expect(menu).toHaveCount(1);
  await button(page, "Close this message").focus();
  await page.keyboard.press("Enter");
  await expect(strip).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
});

test("on a small phone each row is a card, and nothing is wider than the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show);
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "D-30481" })).toBeVisible();
  await box(page, "D-30481").click();
  await button(page, "Delete").click();
  const undo = button(page, "Undo");
  // In sight, although the end of the list is far below.
  await expect(undo).toBeInViewport({ ratio: 1 });
  const wider = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await wider()).toBe(0);
  await button(page, "Filters").click();
  await page.getByRole("dialog", { name: "Filters" }).waitFor();
  await expect.poll(wider).toBe(0);
});

test("names each order of the cards by what it does, and only names by the alphabet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  const orders = page.getByRole("combobox", { name: "Sort by" }).locator("option");
  await expect(orders.filter({ hasText: "Day: Newest first" })).toHaveCount(1);
  await expect(orders.filter({ hasText: /^State/ })).toHaveText([
    "State: Planned first",
    "State: Failed first",
  ]);
  await expect(orders.filter({ hasText: "A to Z" })).toHaveText([
    "Customer: A to Z",
    "Place: A to Z",
    "Driver: A to Z",
  ]);
});

test("no button above the list lies over another, however wide the page is", async ({ page }) => {
  await openPiece(page, show);
  for (const width of [320, 390, 600, 800, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await expect(page.getByRole("button", { name: /^Columns/ })).toBeVisible();
    const over = () =>
      page.locator("[data-slot=data-table-toolbar]").evaluate((toolbar) => {
        // The button that empties the search lies in its field.
        const all = [
          ...toolbar.querySelectorAll("button:not([data-slot=search-field-clear]),input"),
        ]
          .map((element) => ({ element, at: element.getBoundingClientRect() }))
          .filter(({ at }) => at.width > 1 && at.left > -9999);
        return all.flatMap(({ element, at }, place) =>
          all
            .slice(place + 1)
            .filter(
              ({ at: other }) =>
                Math.min(at.right, other.right) - Math.max(at.left, other.left) > 1 &&
                Math.min(at.bottom, other.bottom) - Math.max(at.top, other.top) > 1,
            )
            .map((other) => `${element.textContent} over ${other.element.textContent}`),
        );
      });
    await expect.poll(over, `at ${width} px`).toEqual([]);
  }
});

test("on paper stands the list without its buttons", async ({ page }) => {
  await openPiece(page, show);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("searchbox")).toBeHidden();
  await expect(button(page, "Export")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Pages of deliveries" })).toBeHidden();
  await expect(page.getByRole("table")).toBeVisible();
});
