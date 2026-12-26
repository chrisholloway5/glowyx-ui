import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "table-booking", show: "block" };
const phone = "+351 210 555 019";
const booking = {
  kind: "table",
  people: 2,
  day: "2026-10-09",
  start: "2026-10-09T18:00:00+01:00",
  until: "2026-10-09T20:00:00+01:00",
  name: "Ines",
  phone: "+351 912 000 000",
  wishes: "",
  state: "confirmed",
  code: "KX4P",
};

const time = (page: Page, name: string) =>
  page.getByRole("radio", { name: new RegExp(`^${name}`) });
const people = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const day = (page: Page, name: RegExp) => page.getByRole("gridcell").getByRole("button", { name });

async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}

async function fill(page: Page) {
  await page.getByLabel("Name").fill("Ines");
  await page.getByLabel("Telephone").fill("+351 912 000 000");
}

test("has all three questions and the telephone on the first screen of a phone", { tag }, async ({
  page,
}) => {
  await open(page, 390, 640);
  await expect(page.getByRole("link", { name: phone }).first()).toBeInViewport({ ratio: 1 });
  await expect(people(page, "8")).toBeInViewport({ ratio: 1 });
  await expect(day(page, /13 October/)).toBeInViewport({ ratio: 1 });
  await expect(time(page, "13:15")).toBeInViewport({ ratio: 1 });
  await expect(time(page, "18:30")).toBeInViewport({ ratio: 1 });
});

test("three presses reach the details in a sheet, which keeps what was typed", { tag }, async ({
  page,
}) => {
  await open(page, 390, 760);
  await people(page, "4").click();
  await day(page, /11 October/).click();
  await time(page, "20:45").click();
  const sheet = page.getByRole("dialog", { name: "Your details" });
  await expect(sheet.getByText("Sunday 11 October, 20:45 · 4 people")).toBeVisible();
  await expect(sheet.getByText("The table is yours until 22:45.")).toBeVisible();
  await expect(sheet.getByRole("link", { name: phone })).toBeVisible();
  await sheet.getByLabel("Name").fill("Ines");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(time(page, "20:45")).toBeFocused();
  await page.getByRole("button", { name: "Your details" }).click();
  await expect(sheet.getByLabel("Name")).toHaveValue("Ines");
  await fill(page);
  await sheet.getByRole("button", { name: "Ask for this table" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("heading", { name: "Asked for, not yet confirmed" })).toBeFocused();
  await expect(page.getByText("Your table is booked")).toHaveCount(0);
});

test("the arrow keys go through the times without a sheet over them", { tag }, async ({ page }) => {
  await open(page, 390, 760);
  await people(page, "2").focus();
  await page.keyboard.press("ArrowRight");
  await expect(people(page, "3")).toBeChecked();
  await time(page, "18:00").focus();
  await page.keyboard.press("ArrowDown");
  await expect(time(page, "18:30")).toBeChecked();
  await expect(time(page, "18:30")).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Your details" })).toBeVisible();
});

test("beside a mouse the details open below, and nothing above them moves", { tag }, async ({
  page,
}) => {
  await open(page, 1280, 900);
  const button = time(page, "21:15");
  const before = await button.boundingBox();
  await button.click();
  await expect(page.getByRole("region", { name: "Your details" })).toBeVisible();
  expect(await button.boundingBox()).toEqual(before);
  await page.getByRole("button", { name: "Ask for this table" }).click();
  await expect(page.getByLabel("Name")).toBeFocused();
  await expect(page.getByText("Whom is the table for?")).toBeVisible();
  await fill(page);
  await page.getByLabel("Telephone").press("Enter");
  await expect(page.getByRole("heading", { name: "Asked for, not yet confirmed" })).toBeFocused();
});

test("offers near times on a full evening, and a place on the waiting list", { tag }, async ({
  page,
}) => {
  await open(page, 390, 760);
  await day(page, /10 October.*Full/).click();
  await expect(page.getByText("Nothing free on Saturday 10 October for 2 people.")).toBeVisible();
  await page.getByRole("button", { name: "Waiting list" }).click();
  const sheet = page.getByRole("dialog", { name: "Your details" });
  await sheet.getByLabel("The time you'd like").selectOption("19:00");
  await expect(sheet.getByText("Saturday 10 October, 19:00 · 2 people")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await page.getByRole("button", { name: "Sunday 11 October, 18:30" }).click();
  await expect(sheet.getByText("Sunday 11 October, 18:30 · 2 people")).toBeVisible();
});

test("nine on New Year's Eve ask for a table, and are told that it is a request", { tag }, async ({
  page,
}) => {
  await open(page, 1280, 900);
  await people(page, "More").click();
  await expect(page.getByRole("textbox", { name: "How many" })).toHaveValue("9");
  await page.getByRole("button", { name: /^(Choose a|Change the) day/ }).click();
  const calendar = page.getByRole("dialog");
  await calendar.getByRole("button", { name: "Next month" }).click();
  await calendar.getByRole("button", { name: "Next month" }).click();
  await expect(
    calendar.getByRole("button", { name: /25 December.*Closed, Christmas/ }),
  ).toHaveCount(1);
  await calendar.getByRole("button", { name: /31 December/ }).click();
  await expect(page.getByText("New Year's Eve: 18:00 to 23:30")).toBeVisible();
  await page.getByLabel("The time you'd like").selectOption("20:00");
  await page.getByRole("button", { name: "Your details" }).click();
  await fill(page);
  await page.getByRole("button", { name: "Ask for a large table" }).click();
  await expect(page.getByRole("heading", { name: "We have your request" })).toBeFocused();
  await expect(page.getByText("Thursday 31 December, 20:00")).toBeVisible();
});

test("gives a table back, and the title that says so has the focus", { tag }, async ({ page }) => {
  await open(page, 390, 760, { booking });
  await expect(page.getByRole("heading", { name: "Your table is booked" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to calendar" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Yes, give it back" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Your table is given back" })).toBeFocused();
});

test("has the telephone, the hours and the address without scripts", { tag }, async ({
  browser,
  page,
}) => {
  await open(page, 390, 800);
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByText("To book, ring us:")).toBeVisible();
  await expect(plain.getByRole("link", { name: phone }).first()).toBeVisible();
  await expect(plain.getByRole("table", { name: "When we cook" })).toBeVisible();
  await expect(plain.getByRole("radio")).toHaveCount(0);
  await plain.context().close();
});

test.describe("for a guest in Tokyo", () => {
  test.use({ timezoneId: "Asia/Tokyo" });

  test("the times stay those of the restaurant, and it says so", { tag }, async ({ page }) => {
    await open(page, 1280, 900);
    await expect(time(page, "18:00")).toBeVisible();
    await expect(page.getByText("These are times of the restaurant's clock")).toBeVisible();
    await time(page, "21:15").click();
    await expect(page.getByText("Friday 9 October, 21:15 · 2 people")).toBeVisible();
  });
});
