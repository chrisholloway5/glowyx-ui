import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const slot = "[data-slot=time-slot]";

test.use({ timezoneId: "America/New_York", locale: "en-US" });

/** Monday, January 11, 2027, at noon in New York, while the clock goes on. */
const open = async (page: Page, props: Readonly<Record<string, unknown>> = {}) => {
  await page.clock.install({ time: new Date("2027-01-11T17:00:00Z") });
  await openPiece(page, { id: "contact-booking", show: "block" }, { props });
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const isWithin = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("a time, then who comes, and the sample says that nothing is booked", { tag }, async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 720 });
    await open(page);
    const chosen = page.locator(slot).last();
    const name = (await chosen.textContent())?.trim() ?? "";
    await chosen.click();
    await expect(page.getByRole("form")).toHaveCount(0);
    await button(page, "Next").click();

    const heading = page.locator("[data-chosen]");
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(heading).toContainText(name.replace(/\s*[AP]M$/, ""));
    await expect(page.getByText(/^New York time \(GMT.5\), .+ in Ghent$/)).toBeVisible();
    const note = page.getByText("Nothing is booked yet.");
    await expect(note).toBeVisible();
    // On a phone the note stands below the button, no higher than its few lines.
    expect((await note.boundingBox())?.height).toBeLessThan(100);
    expect(await isWithin(page)).toBe(true);

    // Back to the same time, and on again with what was written.
    await page.getByLabel("Name").fill("Pim Aldercott");
    await button(page, "Another time").click();
    await expect(page.locator(slot).and(page.locator("[data-checked]"))).toBeFocused();
    await button(page, "Next").click();
    await expect(page.getByLabel("Name")).toHaveValue("Pim Aldercott");
    await page.getByLabel("Email address").fill("pim@home.example");
    await button(page, "Book this time").click();

    const title = page.getByRole("heading", { name: "Nothing is booked. This is a sample" });
    await expect(title).toBeVisible();
    await expect(title).toBeInViewport();
    await expect(page.getByText("It is booked")).toHaveCount(0);
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      button(page, "Add to calendar").click(),
    ]);
    const entry = await readFile(await file.path(), "utf8");
    expect(entry).toMatch(/^SUMMARY:Sample\\, not booked: Talk with Maud Everlant\s*$/m);
    expect(entry).toMatch(/^DTSTART.*:202701\d\dT\d{6}Z?\s*$/m);
    expect(await isWithin(page)).toBe(true);
  }
});

test("a booked time says so in the window, also below a long form", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  await page.addStyleTag({ content: "body { padding-block: 900px }" });
  await page.locator(slot).last().click();
  await button(page, "Next").click();
  await page.getByLabel("Name").fill("Pim Aldercott");
  await page.getByLabel("Email address").fill("pim@home.example");
  // What is said about the booking takes the place of the form. Its end would be seen here, and not its title.
  await page.locator("[data-chosen]").evaluate((each) => {
    window.scrollBy(0, each.getBoundingClientRect().top + 200);
  });
  await button(page, "Book this time").evaluate((each) => each.focus({ preventScroll: true }));
  await page.keyboard.press("Enter");
  const title = page.getByRole("heading", { name: "Nothing is booked. This is a sample" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport({ ratio: 1 });
});

test("the keys alone mark a time and open the form", { tag }, async ({ page }) => {
  await open(page, { times: ["2027-01-12T15:00:00Z", "2027-01-12T15:30:00Z"] });
  await page.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowRight");
  const second = page.getByRole("radio").nth(1);
  await expect(second).toBeFocused();
  await expect(second).toBeChecked();
  await expect(page.getByRole("form")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(button(page, "Next")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-chosen]")).toBeFocused();
  await expect(page.locator("[data-chosen]")).toContainText("10:30");
});

test("another time zone changes the times and the form", { tag }, async ({ page }) => {
  await open(page, { times: ["2027-01-12T15:00:00Z"] });
  const zone = page.getByRole("combobox", { name: "Your time zone" });
  await expect(zone).toHaveValue(/^New York/);
  await expect(page.locator(slot)).toContainText("10:00");
  await zone.click();
  await zone.fill("Brussels");
  await page.getByRole("option", { name: /Brussels/ }).click();
  await expect(page.locator(slot)).toContainText("4:00");
  await page.locator(slot).click();
  await button(page, "Next").click();
  // The clock of the studio: there is no second time to name.
  await expect(page.getByText(/^Brussels time \(GMT.1\)$/)).toBeVisible();
});

test("a week on a phone and a month beside the times, and nothing sticks out", { tag }, async ({
  page,
}) => {
  await open(page);
  for (const [width, isMonth] of [
    [1280, true],
    [768, true],
    [390, false],
    [320, false],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await expect(button(page, isMonth ? "Next month" : "Next days")).toBeVisible();
    await expect(button(page, isMonth ? "Next days" : "Next month")).toHaveCount(0);
    expect(await isWithin(page), `${width} px`).toBe(true);
  }
});

test("the times begin where the words above them do", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const left = async (what: string) => (await page.locator(what).first().boundingBox())?.x ?? 0;
  const words = await left("[data-slot=section-description]");
  expect(Math.abs((await left("[data-slot=appointment-picker]")) - words)).toBeLessThan(1);
});

test("without a free time it says so, and the other way stays", { tag }, async ({ page }) => {
  await open(page, { times: [] });
  await expect(page.getByText(/^No free times on /).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Write to Maud" })).toBeVisible();
});
