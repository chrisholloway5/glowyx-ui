import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("duration-field");
const everywhere = { tag: "@engines" };
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
const partOf = (page: Page, name: string) => page.getByRole("spinbutton", { name });

test(
  "is typed by a keyboard, and by a phone's, which names no keys",
  everywhere,
  async ({ page }) => {
    await open(page, "Parts");
    const [hours, minutes] = [partOf(page, "hours"), partOf(page, "minutes")];
    await page.getByText("Time spent").click();
    await expect(hours).toBeFocused();
    await page.keyboard.type("1h45");
    await expect(hours).toHaveValue("1");
    await expect(minutes).toHaveValue("45");
    await expect(minutes).toBeFocused();
    // A press on a unit means the number beside it.
    await page.getByText("hr", { exact: true }).click();
    await expect(hours).toBeFocused();
    await page.keyboard.insertText("2");
    await expect(hours).toHaveValue("2");
    await minutes.click();
    await page.keyboard.insertText("9");
    await page.keyboard.insertText("5");
    await expect(minutes).toHaveValue("95");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("sent")).toHaveText("215");
    await expect(hours).toHaveValue("3");
    await expect(minutes).toHaveValue("35");
  },
);

test("refuses what is too long, and says how long it may be", everywhere, async ({ page }) => {
  await open(page, "Parts");
  const hours = partOf(page, "hours");
  await partOf(page, "minutes").click();
  await page.keyboard.type("500");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter 8 hours or less.")).toBeVisible();
  await expect(hours).toHaveValue("8");
  await expect(hours).toBeFocused();
  await page.keyboard.type("7");
  await expect(partOf(page, "minutes")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("sent")).toHaveText("440");
  await expect(page.getByText("Enter 8 hours or less.")).toBeHidden();
});

test("reads a text without moving what stands below it", everywhere, async ({ page }) => {
  await open(page, "Text");
  const text = page.getByRole("textbox", { name: "Time spent" });
  const save = page.getByRole("button", { name: "Save" });
  await expect(page.getByText("Try 1h 30m or 90 min")).toBeVisible();
  const { y } = await boxOf(save);
  await text.click();
  await page.keyboard.type("1:3");
  await page.keyboard.type("0");
  await expect(page.locator("[data-slot=duration-field-reading]")).toHaveText("1 hour 30 minutes");
  expect((await boxOf(save)).y).toBe(y);
  await page.keyboard.press("ArrowUp");
  await expect(text).toHaveValue("1h 31m");
  await page.getByRole("button", { name: "30 min" }).click();
  await expect(text).toHaveValue("30m");
  expect((await boxOf(save)).y).toBe(y);
  // Beside the text, in its frame.
  const frame = await boxOf(page.locator("[data-slot=duration-field-frame]"));
  await page.mouse.click(frame.x + 4, frame.y + frame.height / 2);
  await expect(text).toBeFocused();
  await text.fill("45 min");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("sent")).toHaveText("45");
  await expect(text).toHaveValue("45m");
});

test("runs from right to left in Arabic, with its keys", everywhere, async ({ page }) => {
  await open(page, "Arabic", { dir: "rtl" });
  const parts = page.getByRole("spinbutton");
  const [hours, minutes] = [parts.first(), parts.last()];
  const [hourBox, minuteBox] = [await boxOf(hours), await boxOf(minutes)];
  expect(minuteBox.x + minuteBox.width).toBeLessThan(hourBox.x);
  await hours.click();
  await page.keyboard.press("ArrowLeft");
  await expect(minutes).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(minutes).toHaveValue("٣١");
  await page.keyboard.press("ArrowRight");
  await expect(hours).toBeFocused();
});

for (const size of [100, 200]) {
  test(
    `stays inside its frame in a narrow row, with text of ${size} %`,
    everywhere,
    async ({ page }) => {
      await open(page, "Narrow");
      await page.addStyleTag({ content: `html{font-size:${size}%}` });
      const frame = await boxOf(page.locator("[data-slot=duration-field-frame]"));
      const inside = page.locator(
        ":is([data-slot=duration-field-unit],[data-slot=date-segment],[data-slot=duration-field-clear])",
      );
      await expect(inside).toHaveCount(7);
      for (const each of await inside.all()) {
        const box = await boxOf(each);
        expect(box.x).toBeGreaterThanOrEqual(frame.x);
        expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
        expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
      }
      const save = await boxOf(page.getByRole("button", { name: "Save" }));
      expect(save.x).toBeGreaterThanOrEqual(frame.x + frame.width);
    },
  );
}
