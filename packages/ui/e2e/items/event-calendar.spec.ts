import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/event-calendar.fixture");
const everywhere = { tag: "@engines" };

const lunch = (page: Page) => page.getByRole("button", { name: /^Lunch/ });

test("offers buttons where there is room, and a list where there isn't", async ({ page }) => {
  await open(page);
  const choice = page.getByRole("group", { name: "View" });
  const list = page.getByRole("combobox", { name: "View" });
  await expect(choice).toBeVisible();
  await expect(list).toBeHidden();
  await choice.getByRole("button", { name: "Day" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(
    /^Wednesday,? 23 December 2026$/,
  );

  await page.setViewportSize({ width: 360, height: 700 });
  await expect(choice).toBeHidden();
  await list.click();
  await page.getByRole("option", { name: "Week" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("21–27 December 2026");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("one event is pressed, dragged, and moved with the keys", everywhere, async ({ page }) => {
  await open(page);
  const before = await lunch(page).boundingBox();
  await lunch(page).click();
  const details = page.getByRole("dialog", { name: "Lunch" });
  await expect(details).toBeVisible();
  // Beside its event.
  const box = await details.boundingBox();
  expect(box?.y ?? 0).toBeLessThan((before?.y ?? 0) + (before?.height ?? 0) + 40);
  await page.keyboard.press("Escape");
  await expect(details).toBeHidden();
  await expect(lunch(page)).toBeFocused();

  const target = await page.getByTestId("2026-12-24").boundingBox();
  if (!before || !target) throw new Error("not drawn");
  await page.mouse.move(before.x + 20, before.y + 10);
  await page.mouse.down();
  await page.mouse.move(target.x + 20, before.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect(lunch(page)).toHaveAccessibleName(/Thursday,? 24 December, 12:00 to 13:00/);
  await expect(details).toBeHidden();

  await lunch(page).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(lunch(page)).toHaveAccessibleName(/Friday,? 25 December, 12:00 to 13:00/);
  await expect(lunch(page)).toBeFocused();
  await expect(details).toBeHidden();
});

test("letters work inside, and only there", async ({ page }) => {
  await open(page);
  const title = page.getByRole("heading", { level: 2 });
  await page.getByRole("textbox", { name: "Outside" }).pressSequentially("d");
  await expect(title).toHaveText("21–27 December 2026");
  await lunch(page).focus();
  await page.keyboard.press("d");
  await expect(title).toHaveText(/^Wednesday,? 23 December 2026$/);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`its buttons have room at 320 px with large text: ${dir}`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await open(page, { dir });
    await page.addStyleTag({ content: "html{font-size:200%}" });
    const nav = page.locator("[data-slot=event-calendar-nav]");
    for (const name of [/^Previous/, "Today", /^Next/]) {
      const button = nav.getByRole("button", { name });
      await expect
        .poll(async () => {
          const box = await button.boundingBox();
          return box && box.x >= 0 && box.x + box.width <= 320 && box.width >= 24;
        })
        .toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
}
