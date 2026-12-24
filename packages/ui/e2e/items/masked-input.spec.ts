import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/masked-input.fixture", "body{margin:0}");
const field = (page: Page) => page.getByRole("textbox", { name: "IBAN" });
const caret = (page: Page) =>
  field(page).evaluate((element: HTMLInputElement) => element.selectionStart);
const put = (page: Page, start: number, end = start) =>
  field(page).evaluate(
    (element: HTMLInputElement, at) => element.setSelectionRange(at[0] as number, at[1] as number),
    [start, end],
  );

test("the caret stays where people type, delete and are refused", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await field(page).focus();
  await page.keyboard.type("de8937040044");
  await expect(field(page)).toHaveValue("DE89 3704 0044");
  await put(page, 7);
  await page.keyboard.type("1");
  await expect(field(page)).toHaveValue("DE89 3710 4004 4");
  expect(await caret(page)).toBe(8);
  await page.keyboard.press("Backspace");
  await expect(field(page)).toHaveValue("DE89 3704 0044");
  expect(await caret(page)).toBe(7);
  await put(page, 1);
  await page.keyboard.type("5");
  await expect(field(page)).toHaveValue("DE89 3704 0044");
  expect(await caret(page)).toBe(1);
  // Over the space between two groups.
  await put(page, 5);
  await page.keyboard.press("Backspace");
  await expect(field(page)).toHaveValue("DE83 7040 044");
  expect(await caret(page)).toBe(3);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the guide goes on where the text ends, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    await field(page).focus();
    await page.keyboard.type("DE89370");
    const [input, copy] = await page.evaluate(() => {
      const element = document.querySelector("[data-slot=masked-input-text]") as HTMLInputElement;
      const guide = document.querySelector("[data-slot=masked-input-guide]") as HTMLElement;
      const style = getComputedStyle(element);
      const other = getComputedStyle(guide);
      return [
        [element.getBoundingClientRect().x, style.font, style.textAlign, style.letterSpacing],
        [guide.getBoundingClientRect().x, other.font, other.textAlign, other.letterSpacing],
      ];
    });
    expect(input?.[0]).toBeCloseTo(copy?.[0] as number, 0);
    expect(input?.[1]).toBe(copy?.[1]);
    expect(input?.[3]).toBe(copy?.[3]);
    // `dir` turns "start" to the left in both.
    expect([input?.[2], copy?.[2]]).toEqual(["start", "start"]);
  });
}

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("the guide doesn't cover what is typed", async ({ page }) => {
    await open(page);
    await field(page).focus();
    await page.keyboard.type("DE89370");
    const typed = page.locator("[data-slot=masked-input-guide] > span").first();
    const box = await typed.boundingBox();
    if (!box) throw new Error("no guide");
    // Without the line that begins right after it.
    const clip = { ...box, width: box.width - 3 };
    const beside = await page.screenshot({ clip });
    await page.addStyleTag({ content: "[data-slot=masked-input-guide]{display:none}" });
    expect(beside.equals(await page.screenshot({ clip }))).toBe(true);
  });
});

test("the browser holds back a number that isn't whole and takes people to it", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => window.addEventListener("submit", (event) => event.preventDefault()));
  await field(page).fill("DE89 3704");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(field(page)).toBeFocused();
  await field(page).fill("DE89370400440532013000");
  expect(
    await page
      .locator("form")
      .evaluate((form: HTMLFormElement) => [
        form.checkValidity(),
        new FormData(form).getAll("iban"),
      ]),
  ).toEqual([true, ["DE89370400440532013000"]]);
});
