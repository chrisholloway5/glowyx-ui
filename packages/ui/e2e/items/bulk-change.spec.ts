import { expect, type Page, type Route, test } from "@playwright/test";
import { blockFromServer } from "./block-from-server.ts";
import { openPiece } from "./page.js";

const show = { id: "bulk-change", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const look = (page: Page) => page.getByRole("region", { name: "Before and after" });

async function open(page: Page, size = { width: 1280, height: 900 }) {
  await page.setViewportSize(size);
  await openPiece(page, show);
  await button(page, "Change…").click();
  await expect(page.getByRole("dialog", { name: "Change 80 articles" })).toBeVisible();
}

async function pick(page: Page, name: string, option: string, at = 0) {
  await page.getByRole("combobox", { name, exact: true }).nth(at).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
}

test("shows what becomes of each, and pages through all of them", async ({ page }) => {
  await open(page);
  await pick(page, "Field", "Group");
  await pick(page, "Value", "Wooden toys");
  // 30 have it already, and of the other 50 two are locked.
  await expect(page.getByText("Changes 48 of 80")).toBeVisible();
  await expect(look(page).getByRole("row")).toHaveCount(11);
  await expect(look(page).getByText("4 articles can't be changed")).toBeVisible();
  await expect(look(page).getByText("It is in the open order 4471.").first()).toBeVisible();
  for (let at = 0; at < 4; at++) await button(page, "The next ten").click();
  await expect(look(page).getByText("41 to 48 of 48")).toBeVisible();
  await expect(look(page).getByRole("row")).toHaveCount(9);
  await expect(button(page, "The next ten")).toBeFocused();
});

test("works with the keyboard alone, and puts the focus where it goes on", async ({ page }) => {
  await open(page);
  const field = page.getByRole("combobox", { name: "Field" });
  await button(page, "Change").press("Enter");
  await expect(field).toBeFocused();
  await expect(page.getByText("Choose what should change.")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Tax class" })).toBeVisible();
  await page.keyboard.type("Tax");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(field).toBeFocused();
  await button(page, "Change").press("Enter");
  const value = page.getByRole("combobox", { name: "Value" });
  await expect(value).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Reduced rate" })).toBeVisible();
  await page.keyboard.type("Red");
  await page.keyboard.press("Enter");
  await button(page, "Change").press("Enter");
  await expect(button(page, "Stop")).toBeFocused();
  // It runs on: closing it would look like stopping it.
  await page.keyboard.press("Escape");
  await expect(button(page, "Stop")).toBeVisible();
  await expect(page.getByText("76 articles changed")).toBeFocused();
  await button(page, "Undo").press("Enter");
  await expect(page.getByText("76 articles as before again")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button(page, "Change…")).toBeFocused();
});

test("tags are added to those that are there, and Stop leaves the rest alone", async ({ page }) => {
  await open(page);
  await pick(page, "Field", "Tags");
  await page.getByRole("combobox", { name: "Value" }).click();
  await page.getByRole("option", { name: "Christmas" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Tags, add, Christmas" })).toBeVisible();
  await expect(
    look(page).getByRole("cell", { name: "Bestseller, Christmas" }).first(),
  ).toBeVisible();
  await button(page, "Change").click();
  await button(page, "Stop").click();
  await expect(page.getByText(/^\s*\d+ of \d+ articles changed$/)).toBeFocused();
  await expect(page.getByText(/You stopped it\./)).toBeVisible();
  await page.getByRole("button", { name: /^Go on with the \d+$/ }).click();
  await expect(page.getByText(/^\s*\d+ articles changed$/)).toBeFocused();
});

test("on a small phone nothing is wider than the screen, and the count stays in sight", async ({
  page,
}) => {
  await open(page, { width: 320, height: 600 });
  await pick(page, "Field", "Workshop");
  await pick(page, "How", "Empty it");
  await expect(page.getByText(/^Changes \d+ of 80$/)).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Change")).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  expect(
    await look(page).evaluate((box) => box.getBoundingClientRect().right <= window.innerWidth),
  ).toBe(true);
});

test.describe("all that match, with a server", () => {
  const openMatching = blockFromServer("bulk-change", "bulk-change.given.ts");
  const answer = (route: Route, body: unknown) => route.fulfill({ json: body });

  /** Opens it with this server, chooses a tax class, and gives what was sent for a change. */
  async function choose(
    page: Page,
    counts: readonly number[],
    more: Readonly<Record<string, (route: Route) => Promise<void>>>,
  ) {
    const sent: { changes: unknown; count: number }[] = [];
    let at = 0;
    await openMatching(page);
    await page.route("**/api/*", async (route) => {
      const path = new URL(route.request().url()).pathname.replace("/api/", "");
      if (path === "count") {
        const changed = counts[Math.min(at++, counts.length - 1)];
        return answer(route, { all: 9_140, changed });
      }
      if (path === "change") sent.push(route.request().postDataJSON());
      return more[path]?.(route) ?? answer(route, {});
    });
    await button(page, "Change…").click();
    await expect(page.getByRole("dialog", { name: "Change all 9,140 articles" })).toBeVisible();
    await pick(page, "Field", "Tax class");
    await pick(page, "Value", "Reduced rate");
    await expect(page.getByText(/^Changes [\d,]+ of 9,140$/)).toBeVisible();
    return sent;
  }

  test("changes no more than somebody has read, not even at a double click", async ({ page }) => {
    const sent = await choose(page, [9_000, 9_020], {
      change: (route) => answer(route, { done: 9_020, failed: [] }),
    });
    await expect(page.getByText("Changes 9,000 of 9,140")).toBeVisible();
    await button(page, "Change").dblclick({ delay: 40 });
    await expect(page.getByText(/9,020 would change by now, not 9,000\./)).toBeVisible();
    await expect(page.getByText("Changes 9,020 of 9,140")).toBeVisible();
    expect(sent).toEqual([]);
    await button(page, "Change").press("Enter");
    await expect(page.getByText("9,020 articles changed")).toBeFocused();
    expect(sent).toEqual([
      { changes: [{ field: "tax", verb: "set", value: "Reduced rate" }], count: 9_020 },
    ]);
  });

  test("a key that is held for long doesn't stop what it has begun", async ({ page }) => {
    let stops = 0;
    let finish = () => {};
    const finished = new Promise<void>((done) => {
      finish = done;
    });
    await choose(page, [9_000], {
      stop: (route) => {
        stops++;
        return answer(route, {});
      },
      change: async (route) => {
        await finished;
        await answer(route, { done: 9_000, failed: [] });
      },
    });
    await button(page, "Change").focus();
    await page.keyboard.down("Enter");
    await expect(button(page, "Stop")).toBeFocused();
    await page.keyboard.down("Enter");
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(button(page, "Stop")).not.toHaveAttribute("aria-busy", "true");
    expect(stops).toBe(0);
    // Pressed anew it does.
    await page.keyboard.press("Enter");
    await expect.poll(() => stops).toBe(1);
    finish();
    await expect(page.getByText("9,000 articles changed")).toBeFocused();
  });

  test("a lost answer is said to be one, also after Undo", async ({ page }) => {
    let tries = 0;
    const sent = await choose(page, [9_000, 9_000, 4_000], {
      change: (route) =>
        tries++ === 0 ? route.abort() : answer(route, { done: 4_000, failed: [] }),
      undo: (route) => answer(route, 4_000),
    });
    await button(page, "Change").click();
    await expect(page.getByText(/It broke off, and some may be changed already\./)).toBeVisible();
    // By now the server counts only those that the lost try has left.
    await button(page, "Change").press("Enter");
    await expect(page.getByText("4,000 articles changed")).toBeFocused();
    expect(sent.map(({ count }) => count)).toEqual([9_000, 4_000]);
    await button(page, "Undo").click();
    await expect(page.getByText("4,000 articles as before again")).toBeFocused();
    await expect(page.getByText(/One try got no answer\./)).toBeVisible();
  });
});
