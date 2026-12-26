import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/size-guide.fixture");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
};

test("the head and the sizes stay in view while the rest scrolls", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const tall = page.locator("#tall");
  const scroller = tall.locator("[data-slot=table-container]");
  await scroller.focus();
  await expect(scroller).toBeFocused();
  const head = tall.getByRole("columnheader", { name: "Size", exact: true });
  const before = await boxOf(head);
  await scroller.evaluate((element) => element.scrollTo(60, 200));
  const after = await boxOf(head);
  expect(Math.abs(after.x - before.x)).toBeLessThan(1.5);
  // The caption goes, and the head is at the top of the box from then on.
  const frame = await boxOf(scroller);
  expect(Math.abs(after.y - frame.y)).toBeLessThan(2);
  const size = tall.getByRole("rowheader", { name: "S8", exact: true });
  await size.scrollIntoViewIfNeeded();
  expect(Math.abs((await boxOf(size)).x - before.x)).toBeLessThan(1.5);
});

test("the finder takes its answer on Enter, sends no form and chooses the size", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const chosen = page.locator("#chosen");
  await chosen.getByRole("textbox", { name: "Chest" }).focus();
  await page.keyboard.type("86");
  await page.keyboard.press("Enter");
  await expect(chosen.getByText("Your size is S2.").first()).toBeVisible();
  await expect(page.locator("#chosen-value")).toHaveText("null 0");
  const take = chosen.getByRole("button", { name: "Choose S2" });
  await take.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#chosen-value")).toHaveText("s2 0");
  // The button is still there, so the focus is too.
  await expect(chosen.locator("[data-slot=size-guide-take]")).toBeFocused();
});

test("the unit changes with the arrow keys, and the length stays", async ({ page }) => {
  await openPage(page);
  const chosen = page.locator("#chosen");
  const chest = chosen.getByRole("textbox", { name: "Chest" });
  await chest.fill("86");
  await chosen.getByRole("radio", { name: "cm" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(chosen.getByRole("radio", { name: "in", exact: true })).toBeChecked();
  await expect(chest).toHaveValue("33.9");
  await expect(chosen.getByText("Your size is S2.").first()).toBeVisible();
});

test("a press anywhere in a row chooses its size once", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await openPage(page);
  const row = page.locator("#chosen").getByRole("row", { name: /^S3/ });
  await row.getByRole("cell").first().click();
  await expect(page.locator("#chosen-value")).toHaveText("s3 0");
  await expect(row).toHaveAttribute("data-selected", "true");
  await page.locator("#chosen").getByRole("button", { name: "S4", exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#chosen-value")).toHaveText("s4 0");
});

test("where there is no room each size is a list, and the table is gone for everybody", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPage(page);
  const chosen = page.locator("#chosen");
  await expect(chosen.getByRole("table")).toHaveCount(0);
  const list = chosen.getByRole("region", { name: "Measures in centimetres" });
  await expect(list).toBeVisible();
  await list.getByRole("button", { name: "S2", exact: true }).click();
  await expect(page.locator("#chosen-value")).toHaveText("s2 0");
  await page.setViewportSize({ width: 800, height: 800 });
  await expect(chosen.getByRole("table")).toBeVisible();
  await expect(list).toBeHidden();
});

test("the unit's field and its unit stand in one line side by side on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPage(page);
  const chosen = page.locator("#chosen");
  const [chest, waist] = [
    await boxOf(chosen.locator("[data-slot=input-group]").first()),
    await boxOf(chosen.locator("[data-slot=input-group]").nth(1)),
  ];
  expect(chest.y).toBe(waist.y);
  expect(chest.height).toBeLessThan(50);
});

test("it scrolls inside a dialog on a phone, and nothing stands out", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 });
  await openPage(page);
  await page.getByRole("button", { name: "Size guide" }).click();
  const dialog = page.getByRole("dialog", { name: "Trousers" });
  await expect(dialog.getByRole("table")).toBeVisible();
  const scroller = dialog.locator("[data-slot=table-container]");
  const [inner, outer] = [await boxOf(scroller), await boxOf(dialog)];
  expect(inner.x).toBeGreaterThanOrEqual(outer.x);
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
  const last = dialog.getByRole("rowheader", { name: "S12", exact: true });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Size guide" })).toBeFocused();
});

test("a measure with a long name breaks it before the table has to scroll", async ({ page }) => {
  await openPage(page);
  const scroller = page.locator("#named [data-slot=table-container]");
  await expect(scroller.getByRole("cell", { name: "23" })).toBeVisible();
  expect(await scroller.evaluate((each) => each.scrollWidth - each.clientWidth)).toBeLessThan(1);
});

for (const id of ["long", "long-rtl"]) {
  test(`words of forty wide letters break at 220 px (${id})`, async ({ page }) => {
    await openPage(page);
    const section = page.locator(`#${id}`);
    await section.getByRole("textbox").fill("90");
    await expect(section.locator("[data-slot=size-guide-found]")).toBeVisible();
    const out = await section.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return [...element.querySelectorAll<HTMLElement>("[data-slot]")]
        .filter((each) => !each.closest(".sr-only") && each.offsetWidth > 0)
        .filter((each) => {
          const own = each.getBoundingClientRect();
          return own.right > box.right + 1 || own.left < box.left - 1;
        })
        .map((each) => each.dataset.slot);
    });
    expect(out).toEqual([]);
  });
}
