import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/link-overlay.fixture");
const everywhere = { tag: "@engines" };

const card = (page: Page) => page.getByTestId("card");
const counts = (page: Page) => page.getByTestId("counts");
const link = (page: Page) => page.getByRole("link", { name: "Baking in winter", exact: true });
const ring = (area: Locator) =>
  area.evaluate((area) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(area);
    return outlineStyle === "none" ? "none" : outlineWidth;
  });

/** A place in the element, in from its end and its bottom. */
async function corner(area: Locator) {
  const box = await area.boundingBox();
  if (!box) throw new Error("It has no box");
  return { x: box.x + box.width - 6, y: box.y + box.height - 6 };
}

test("a press on an empty corner follows the link once", everywhere, async ({ page }) => {
  await open(page);
  const { x, y } = await corner(card(page));
  await page.mouse.click(x, y);
  await expect(counts(page)).toHaveText("1 opened, 0 saved");
  expect(page.url()).toContain("#post");
  // On the text of the card as well.
  await page.getByText("Six minutes to read").click({ force: true });
  await expect(counts(page)).toHaveText("2 opened, 0 saved");
});

test("a button and a link inside answer for themselves", everywhere, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(counts(page)).toHaveText("0 opened, 1 saved");
  await page.getByRole("link", { name: "Bread" }).click();
  await expect(counts(page)).toHaveText("0 opened, 1 saved");
  expect(page.url()).toContain("#bread");
});

test("the surface is the browser's link: Ctrl opens a tab", async ({ page, context }) => {
  await open(page);
  const { x, y } = await corner(card(page));
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    page.keyboard.down("ControlOrMeta").then(() => page.mouse.click(x, y)),
  ]);
  await page.keyboard.up("ControlOrMeta");
  expect(tab.url()).toContain("#post");
  expect(page.url()).not.toContain("#post");
});

test(
  "focus on the link goes round the area, and on a button only round it",
  everywhere,
  async ({ page }) => {
    await open(page);
    expect(await ring(card(page))).toBe("none");
    await link(page).focus();
    await expect.poll(() => ring(card(page))).toBe("3px");
    await page.getByRole("button", { name: "Save" }).focus();
    await expect.poll(() => ring(card(page))).toBe("none");
  },
);

test("a paragraph can be selected where the area allows it", everywhere, async ({ page }) => {
  await open(page);
  const area = page.getByTestId("selectable");
  const number = area.getByText("NL91");
  // On the first word: the middle of the paragraph may lie behind its text.
  await number.dblclick({ position: { x: 12, y: 8 } });
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe("NL91");
  // The hidden words about the new tab don't hold the surface: it covers the whole area.
  const covers = await area.evaluate((area) => {
    const link = area.querySelector("a") as HTMLElement;
    const { width, height } = getComputedStyle(link, "::after");
    return [
      Number.parseFloat(width) - area.clientWidth,
      Number.parseFloat(height) - area.clientHeight,
    ];
  });
  for (const difference of covers) expect(Math.abs(difference)).toBeLessThan(1);
});

test("a title that is cut shows all of itself to a pointer, and opens the link", async ({
  page,
}) => {
  await open(page);
  const title = page.getByTestId("long").locator("[data-slot=truncate]");
  await title.hover();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText(
    /much too long for its card$/,
  );
  await title.click();
  expect(page.url()).toContain("#long");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("a card isn't left lit after a tap on a button in it", async ({ page }) => {
    await open(page);
    const look = () =>
      card(page).evaluate((card) => {
        const { boxShadow, borderColor } = getComputedStyle(card);
        return `${boxShadow} ${borderColor}`;
      });
    const before = await look();
    await page.getByRole("button", { name: "Save" }).tap();
    await expect(counts(page)).toHaveText("0 opened, 1 saved");
    // Longer than the fade.
    await page.waitForTimeout(300);
    expect(await look()).toBe(before);
  });
});

test("without an area it is a link with a size of its own", async ({ page }) => {
  await open(page);
  const alone = page.getByRole("link", { name: "Alone" });
  expect(await alone.evaluate((link) => getComputedStyle(link, "::after").content)).toBe("none");
  await alone.focus();
  await expect.poll(() => ring(alone)).toBe("3px");
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test("the focus is an outline round the area", async ({ page }) => {
    await open(page);
    await link(page).focus();
    await expect.poll(() => ring(card(page))).toBe("3px");
  });
});
