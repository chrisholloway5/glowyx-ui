import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/shortcuts-help.fixture");

test("the question mark opens and closes it, and the focus goes back", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const few = page.getByRole("button", { name: "Few" });
  const dialog = page.getByRole("dialog", { name: "Few keys" });
  await few.focus();
  await page.keyboard.press("?");
  await expect(dialog).toBeVisible();
  // Behind it the page has no keys of its own any more.
  await page.keyboard.press("Control+/");
  await expect(page.getByRole("dialog", { name: "Many keys" })).toHaveCount(0);
  await page.keyboard.press("?");
  await expect(dialog).toHaveCount(0);
  await expect(few).toBeFocused();
});

test("the search stays in view while the list scrolls, and no group is broken", {
  tag: "@engines",
}, async ({ page }) => {
  // Without the opening's movement, so that the places can be compared.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page);
  await page.getByRole("button", { name: "Many" }).click();
  const field = page.getByRole("searchbox");
  await expect(field).toBeFocused();
  const before = await field.boundingBox();
  const last = page.getByText("Three 12", { exact: true });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  expect((await field.boundingBox())?.y).toBeCloseTo(before?.y ?? 0, 0);
  // Every row of a group begins at the same place: none went over to the next column.
  const starts = await page
    .locator("[data-slot=shortcuts-help-group]")
    .evaluateAll((groups) =>
      groups.map(
        (group) =>
          new Set([...group.querySelectorAll("dt")].map((dt) => dt.getBoundingClientRect().left))
            .size,
      ),
    );
  expect(starts).toEqual([1, 1, 1]);
  const columns = await page
    .locator("[data-slot=shortcuts-help-group]")
    .evaluateAll((groups) => new Set(groups.map((it) => it.getBoundingClientRect().left)).size);
  expect(columns).toBe(2);
});

test("the button is hidden where there is only a finger", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await open(page);
  await expect(page.getByRole("button", { name: "Many" })).toBeVisible();
  await expect(page.getByText("Few", { exact: true })).toBeHidden();
  await context.close();
});
