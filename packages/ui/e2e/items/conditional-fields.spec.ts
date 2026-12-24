import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/conditional-fields.fixture");
const top = (page: Page, name: string) =>
  page.getByRole("textbox", { name }).evaluate((el) => el.getBoundingClientRect().top);

test("closed it leaves no gap, and Tab goes past it", async ({ page }) => {
  await open(page);
  const gap = await page.evaluate(() => {
    const [other, note] = document.querySelectorAll("form > [data-slot=field]");
    return (note?.getBoundingClientRect().top ?? 0) - (other?.getBoundingClientRect().bottom ?? 0);
  });
  expect(gap).toBe(24);
  await page.getByRole("checkbox").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Note" })).toBeFocused();
});

test("what stands below moves without a jump, open and closed", async ({ page }) => {
  await open(page);
  // Each place the field below has been in, one for every frame.
  await page.evaluate(() => {
    const places: number[] = [];
    Object.assign(window, { places });
    const note = document.querySelector("form > [data-slot=field]:last-child") as Element;
    const look = () => {
      places.push(note.getBoundingClientRect().top);
      requestAnimationFrame(look);
    };
    look();
    const slow = "*{transition-duration:2s!important;transition-timing-function:linear!important}";
    document.head.append(Object.assign(document.createElement("style"), { textContent: slow }));
  });
  const jumps = async () =>
    page.evaluate(() => {
      const { places } = window as unknown as { places: number[] };
      const steps = places.slice(1).map((at, i) => Math.abs(at - (places[i] as number)));
      const range = Math.max(...places) - Math.min(...places);
      places.length = 0;
      return { largest: Math.max(...steps) / range, range };
    });
  await jumps();
  await page.getByRole("checkbox").click();
  await page.waitForTimeout(2400);
  const opened = await jumps();
  expect(opened.range).toBeGreaterThan(100);
  await page.getByRole("checkbox").click();
  await page.waitForTimeout(2400);
  const closed = await jumps();
  expect(Math.abs(closed.range - opened.range)).toBeLessThan(2);
  // The gap of the form alone would be a seventh of the way.
  expect(opened.largest).toBeLessThan(0.12);
  expect(closed.largest).toBeLessThan(0.12);
});

test("a focus ring in it is whole, and a Select in it is followed", async ({ page }) => {
  await open(page);
  await page.getByRole("checkbox").click();
  const street = page.getByRole("textbox", { name: "Street" });
  await expect(street).toBeVisible();
  const panel = page.locator("[data-slot=conditional-fields-panel]").first();
  await expect(panel).toHaveCSS("overflow", "visible");
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "Switzerland" }).click();
  await expect(page.getByRole("textbox", { name: "Canton" })).toBeVisible();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "Germany" }).click();
  await expect(page.getByRole("textbox", { name: "Canton" })).toBeHidden();
});

test("submitHidden sends what is hidden, but not a question that is hidden in it once more", async ({
  page,
}) => {
  await open(page);
  const sent = () =>
    page.evaluate(() =>
      [...new FormData(document.querySelector("form") as HTMLFormElement)].map(
        ([name, value]) => `${name}=${value}`,
      ),
    );
  expect(await sent()).toEqual(["note=", "street=Elm Road 4", "land=de"]);
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("textbox", { name: "Street" })).toBeVisible();
  expect(await sent()).toEqual(["other=on", "street=Elm Road 4", "land=de", "note="]);
});

test("the first paint stands still", async ({ page }) => {
  await open(page);
  const moving = await page.evaluate(() => document.getAnimations().length);
  expect(moving).toBe(0);
  expect(await top(page, "Note")).toBeLessThan(200);
});
