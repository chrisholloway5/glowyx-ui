import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/form-layout.fixture", "body{margin:0}");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return found;
}

const input = (page: Page, name: string | RegExp) => page.getByRole("textbox", { name });

async function makeWide(page: Page, width: number) {
  await page.locator("#box").evaluate((element, width) => {
    element.style.width = `${width}px`;
  }, width);
}

test("a row holds fewer fields where its own box is narrow, whatever the window", async ({
  page,
}) => {
  await open(page);
  const [town, parcel] = [input(page, "Town"), input(page, /parcel/)];
  await makeWide(page, 600);
  expect((await box(parcel)).x).toBeGreaterThan((await box(town)).x + 200);
  await makeWide(page, 300);
  expect((await box(parcel)).x).toBe((await box(town)).x);
  expect((await box(parcel)).y).toBeGreaterThan((await box(town)).y + 40);
});

test("controls stand on one line under labels of different heights", async ({ page }) => {
  await open(page);
  await makeWide(page, 420);
  expect((await box(input(page, /parcel/))).y).toBeCloseTo((await box(input(page, "Town"))).y, 0);
});

test("a message stays right under its control beside a high one", async ({ page }) => {
  await open(page);
  await makeWide(page, 600);
  const [notes, phone] = [await box(input(page, "Notes")), await box(input(page, "Phone"))];
  expect(phone.y).toBeCloseTo(notes.y, 0);
  const error = await box(page.getByText("Enter a phone number."));
  expect(error.y - phone.y - phone.height).toBeCloseTo(6, 0);
});

test("a legend stands beside the labels, a button and a checkbox beside the controls", async ({
  page,
}) => {
  await open(page);
  await makeWide(page, 600);
  const legend = await box(page.getByText("Plan", { exact: true }));
  const label = await box(page.getByText(/^Seats for/));
  expect(label.height).toBeGreaterThan(legend.height * 1.5);
  expect(legend.y + legend.height).toBeCloseTo(label.y + label.height, 0);
  const button = await box(page.getByRole("button", { name: "Find" }));
  const remember = await box(page.locator("label", { hasText: "Remember" }));
  expect(remember.y + remember.height / 2).toBeCloseTo(button.y + button.height / 2, 0);
});

test("a field takes as many columns as its span says", async ({ page }) => {
  await open(page);
  await makeWide(page, 800);
  const [postcode, city] = [await box(input(page, "Postcode")), await box(input(page, "City"))];
  expect(city.y).toBeCloseTo(postcode.y, 0);
  expect(city.width / postcode.width).toBeGreaterThan(1.9);
  expect(postcode.x + postcode.width).toBeLessThan(city.x);
});

test("a grid keeps a width in a parent that shrinks to fit", async ({ page }) => {
  await open(page);
  expect((await box(input(page, "Shrinks"))).width).toBeGreaterThan(200);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`buttons that stick never cover the field with the focus, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await open(page, { dir });
    const actions = page.locator("[data-slot=form-actions]");
    await input(page, "Question 1").first().focus();
    await expect(actions).toBeInViewport({ ratio: 0.9 });
    for (let i = 2; i <= 24; i++) {
      await page.keyboard.press("Tab");
      const field = input(page, new RegExp(`^Question ${i}$`));
      await expect(field).toBeFocused();
      await expect
        .poll(async () => {
          const { y, height } = await box(field);
          return y + height <= (await box(actions)).y && y >= 0;
        })
        .toBe(true);
    }
    const { y, height } = await box(actions);
    expect(y + height).toBeLessThanOrEqual(501);
  });
}

test("buttons that stick don't cover a wrong field either that the form goes to", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await open(page);
  const country = page.getByRole("combobox", { name: "Country" });
  // Close to the foot of the window, where the browser finds it in view.
  await country.evaluate((element) => element.scrollIntoView({ block: "end" }));
  await page.getByRole("button", { name: "Save" }).click();
  await expect(country).toBeFocused();
  const actions = await box(page.locator("[data-slot=form-actions]"));
  expect(actions.y).toBeLessThan(500);
  await expect
    .poll(async () => {
      const { y, height } = await box(country);
      return y + height <= actions.y;
    })
    .toBe(true);
});

test("nothing scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
