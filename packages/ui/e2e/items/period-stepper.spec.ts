import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("period-stepper");

const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  return box;
};
const steppers = (page: Page) => page.locator("[data-slot=period-stepper]");
const next = (stepper: Locator) => stepper.locator("[data-slot=period-stepper-next]");
const previous = (stepper: Locator) => stepper.locator("[data-slot=period-stepper-previous]");
const text = (stepper: Locator) => stepper.locator("[data-slot=period-stepper-text]");
const middle = async (part: Locator) => {
  const { x, y, width, height } = await boxOf(part);
  return [x + width / 2, y + height / 2] as const;
};

for (const [at, name] of [
  [0, "a label"],
  [1, "a calendar"],
] as const) {
  test(`with ${name}, the arrows stay under the mouse from May to September`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Months");
    const stepper = steppers(page).nth(at);
    const today = stepper.locator("[data-slot=period-stepper-today]");
    const places = () => Promise.all([previous(stepper), next(stepper), today].map(boxOf));
    const before = await places();
    await page.mouse.move(...(await middle(next(stepper))));
    for (const month of ["June", "July", "August", "September"]) {
      await page.mouse.down();
      await page.mouse.up();
      await expect(text(stepper)).toHaveText(`${month} 2026`);
      expect(await places()).toEqual(before);
    }
  });
}

test("the last press before the limit leaves the focus where it was", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Limit");
  const stepper = steppers(page).first();
  await next(stepper).focus();
  await page.keyboard.press("Enter");
  await expect(text(stepper)).toHaveText("December 2026");
  await expect(next(stepper)).toBeFocused();
  await expect(next(stepper)).toHaveAttribute("aria-disabled", "true");
  await expect(next(stepper)).toHaveAccessibleName("Next month");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(text(stepper)).toHaveText("December 2026");
  // "This month" only says so now, and isn't on the way.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(next(stepper)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(previous(stepper)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(text(stepper)).toHaveText("November 2026");
});

for (const width of [320, 900]) {
  test(`at ${width}px nothing moves when React brings the day`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const places = () =>
      page.locator("[data-slot^=period-stepper], button, p").evaluateAll((parts) =>
        parts
          // The text may take two lines, for which there is room.
          .filter((part) => !part.closest("[data-slot=period-stepper-place]"))
          .map((part) => {
            const { x, y, width, height } = part.getBoundingClientRect();
            return [part.getAttribute("data-slot"), x, y, width, height].join(" ");
          }),
      );
    await open(page, "Arrival", { hydrate: "never" });
    const label = page.locator("[data-slot=period-stepper-text]").first();
    await expect(label).toHaveText("\u00a0");
    const today = page.locator("[data-slot=period-stepper-today]").first();
    await expect(today).toBeHidden();
    const before = await places();
    await open(page, "Arrival");
    await expect(label).toHaveText(/\d{4}/);
    await expect(today).toBeVisible();
    expect(await places()).toEqual(before);
  });
}

for (const width of [220, 280, 320]) {
  test(`in ${width}px the arrows and the period stay in one line`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Rooms");
    const room = page.locator(`[data-room="${width}"]`);
    expect(await room.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
    const count = await steppers(room as unknown as Page).count();
    expect(count).toBe(3);
    for (let at = 0; at < count; at++) {
      const stepper = steppers(room as unknown as Page).nth(at);
      const row = stepper.locator("[data-slot=period-stepper-row]");
      const middles = await row
        .locator("> button, > [data-slot=period-stepper-label]")
        .evaluateAll((parts) =>
          parts.map((part) => {
            const { top, height } = part.getBoundingClientRect();
            return Math.round(top + height / 2);
          }),
        );
      expect(middles).toEqual([middles[0], middles[0], middles[0]]);
      // A week over two years takes a line more than the one before, and the row stays as high.
      const { height } = await boxOf(row);
      const shown = await text(stepper).textContent();
      await next(stepper).click();
      await expect(text(stepper)).not.toHaveText(shown ?? "");
      expect((await boxOf(row)).height).toBe(height);
    }
  });
}

test("right to left, the way back is on the right and its arrow points there", async ({ page }) => {
  await open(page, "Months", { dir: "rtl" });
  const stepper = steppers(page).first();
  expect((await boxOf(previous(stepper))).x).toBeGreaterThan((await boxOf(next(stepper))).x);
  await expect(previous(stepper).locator("svg")).toHaveCSS("rotate", "180deg");
  await expect(next(stepper).locator("svg")).toHaveCSS("rotate", "180deg");
  await previous(stepper).click();
  await expect(text(stepper)).toHaveText("April 2026");
});

test("the period opens a calendar on what is chosen, and gets the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Pickers");
  const group = page.getByRole("group", { name: "Month", exact: true });
  const button = group.getByRole("button", { name: "Change month, December 2026" });
  await button.focus();
  await page.keyboard.press("Enter");
  const popup = page.getByRole("dialog", { name: "Choose a month" });
  await expect(popup.getByRole("button", { name: /^Dec, December 2026/ })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(popup).toHaveCount(0);
  const changed = group.getByRole("button", { name: "Change month, November 2026" });
  await expect(changed).toBeFocused();
  // The button with the focus says it by itself. After a step somebody has to.
  await expect(group.getByRole("status")).toHaveText("");
  await next(group).click();
  await expect(group.getByRole("status")).toHaveText("December 2026");
});

test("Escape closes the calendar, and the next press is a press", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Pickers");
  const group = page.getByRole("group", { name: "Day", exact: true });
  const button = group.getByRole("button", { name: "Change day, Thu, December 24, 2026" });
  await button.click();
  const popup = page.getByRole("dialog", { name: "Choose a day" });
  await expect(popup.getByRole("button", { name: /December 24/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(button).toBeFocused();
  await next(group).click();
  await expect(text(group)).toHaveText("Fri, December 25, 2026");
});

test("a week is chosen whole", async ({ page }) => {
  await open(page, "Pickers");
  const group = page.getByRole("group", { name: "Week", exact: true });
  await group.getByRole("button", { name: /^Change week/ }).click();
  const popup = page.getByRole("dialog", { name: "Choose a week" });
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(popup).toHaveCount(0);
  await expect(text(group)).toHaveText(/^Week 51, Dec 14\s?–\s?20, 2026$/);
});

test("the links work before the page's script has come", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Archive", { hydrate: "never" });
  await expect(page.getByRole("link", { name: "Previous month, September 2026" })).toHaveAttribute(
    "href",
    "#2026-09",
  );
  await page.getByRole("link", { name: "Next month, November 2026" }).click();
  await expect(page).toHaveURL(/#2026-11$/);
});

test("a link takes the page there, and one that leads nowhere keeps the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Archive");
  const stepper = steppers(page).first();
  await next(stepper).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#2026-11$/);
  await expect(page.locator("output")).toHaveText("2026-11");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("2026-12");
  await expect(next(stepper)).toBeFocused();
  await expect(next(stepper)).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#2026-12$/);
  await page.goBack();
  await expect(text(stepper)).toHaveText("November 2026");
});

test("Ctrl opens a period elsewhere, and this page stays", async ({ page, context }) => {
  await open(page, "Archive");
  const other = context.waitForEvent("page");
  await next(steppers(page).first()).click({ modifiers: ["ControlOrMeta"] });
  await (await other).close();
  await expect(page.locator("output")).toHaveText("2026-10");
  await expect(text(steppers(page).first())).toHaveText("October 2026");
});

test("the calendar follows the address too", async ({ page }) => {
  await open(page, "Archive");
  await page.getByRole("button", { name: "Change month, October 2026" }).click();
  await page.getByRole("button", { name: /^Mar, March 2026/ }).click();
  await expect(page).toHaveURL(/#2026-03$/);
  await expect(page.locator("output")).toHaveText("2026-03");
});

test("a router keeps the browser on the page, for the links and for the calendar", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Router");
  const address = page.url();
  await next(steppers(page).first()).click();
  await expect(page.locator("output")).toHaveText("2026-11");
  await page.getByRole("button", { name: "Change month, November 2026" }).click();
  await page.getByRole("button", { name: /^Mar, March 2026/ }).click();
  await expect(page.locator("output")).toHaveText("2026-03");
  expect(page.url()).toBe(address);
});
