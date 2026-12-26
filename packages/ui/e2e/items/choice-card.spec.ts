import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/choice-card.fixture");

const cards = (page: Page) =>
  page.locator("#cards [data-slot=choice-card]").evaluateAll((all) =>
    all.map((card) => {
      const { x, y, width, height } = card.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    }),
  );

test("cards in one row are equally high, and choosing one moves nothing", async ({ page }) => {
  await open(page);
  const before = await cards(page);
  expect(before).toHaveLength(3);
  expect(new Set(before.map(([, y]) => y)).size).toBe(1);
  expect(new Set(before.map(([, , , height]) => height)).size).toBe(1);
  const title = page.getByText("Team", { exact: true });
  const titleBefore = await title.boundingBox();
  await page.getByText("Team", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "Team" })).toBeChecked();
  expect(await cards(page)).toEqual(before);
  expect(await title.boundingBox()).toEqual(titleBefore);
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("cards stand below each other and fit", async ({ page }) => {
    await open(page);
    const all = await cards(page);
    expect(new Set(all.map(([x]) => x)).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test("marking a text with the mouse chooses nothing, and neither does a link", async ({ page }) => {
  await open(page);
  const text = page.getByText("For everybody");
  const box = await text.boundingBox();
  if (!box) throw new Error("not drawn");
  await page.mouse.move(box.x + 2, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 8, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => getSelection()?.toString())).toContain("For every");
  const team = page.getByRole("radio", { name: "Team" });
  await expect(team).not.toBeChecked();

  await page.getByRole("link", { name: "Details of Team" }).click();
  await expect(team).not.toBeChecked();
  // The mark is gone, so a plain press chooses again.
  await text.click();
  await expect(team).toBeChecked();
});

/** What a card looks like, without its place and size, once its ring and colours have come or gone. */
const look = (page: Page, id: string) =>
  page.getByTestId(id).evaluate(async (control) => {
    const card = control.closest("[data-slot=choice-card]") as HTMLElement;
    const title = card.querySelector("[data-slot=choice-card-title]") as HTMLElement;
    await Promise.all(card.getAnimations().map((animation) => animation.finished));
    const { borderColor, backgroundColor, boxShadow, cursor, opacity } = getComputedStyle(card);
    return [
      borderColor,
      backgroundColor,
      boxShadow,
      cursor,
      opacity,
      getComputedStyle(title).opacity,
    ];
  });

test("what is on or disabled inside of a card is no state of the card", async ({ page }) => {
  await open(page);
  const plain = await look(page, "plain");
  expect(await look(page, "stepper")).toEqual(plain);
  expect(await look(page, "switch")).toEqual(plain);
  // The focus of a control inside is its own too.
  await page.getByTestId("switch").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("switch")).toBeFocused();
  // The card's own ring fades out first.
  await expect.poll(() => look(page, "switch")).toEqual(plain);
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByTestId("switch")).toBeFocused();
  expect(await look(page, "switch")).not.toEqual(plain);
});

test("a long title stays clear of the control in the corner", async ({ page }) => {
  await open(page);
  const gaps = await page
    .locator("#corners [data-slot=choice-card][data-layout=stack]")
    .evaluateAll((all) =>
      all.map((card) => {
        const title = card.querySelector("[data-slot=choice-card-title]") as HTMLElement;
        const control = card.querySelector("[role=checkbox]") as HTMLElement;
        return control.getBoundingClientRect().left - title.getBoundingClientRect().right;
      }),
    );
  expect(gaps).toHaveLength(3);
  for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(8);
});

test("titles of one row stand on one line, with a description or without", async ({ page }) => {
  await open(page);
  const top = async (id: string) => (await page.getByTestId(id).boundingBox())?.y ?? Number.NaN;
  expect(await top("short")).toBeCloseTo(await top("tall"), 0);
});

test("cards below each other keep their height beside something higher", async ({ page }) => {
  await open(page);
  const cards = page.locator("#beside [data-slot=choice-card]");
  await expect(cards).toHaveCount(2);
  for (const height of await cards.evaluateAll((all) => all.map((card) => card.clientHeight))) {
    expect(height).toBeLessThan(100);
  }
});
