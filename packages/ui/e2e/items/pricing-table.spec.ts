import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "pricing-table", show: "block" };

/** How far the heads of the plans are below the top of the window. */
const headTop = (page: Page) =>
  page.locator("thead").evaluate((head) => Math.round(head.getBoundingClientRect().top));

for (const width of [1280, 360])
  test(`the heads stay in view while the lines go by, at ${width} px`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await openPiece(page, show);
    const line = page.getByRole("row", { name: /^Answers by email/ });
    await line.evaluate((row) => row.scrollIntoView({ block: "center" }));
    await expect.poll(() => headTop(page)).toBe(0);
    await expect(line).toBeInViewport();
    // The lines go under the heads, not over them.
    const covered = await page.locator("thead").evaluate((head) => {
      const { left, bottom, width: wide } = head.getBoundingClientRect();
      const at = document.elementFromPoint(left + wide - 40, bottom - 8);
      return head.contains(at);
    });
    expect(covered).toBe(true);
  });

test("the buttons stand level where one price needs two lines", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  const plan = (id: string, month: number, recommended = false) => ({
    id,
    name: id,
    description: "",
    currency: "USD",
    prices: { month },
    recommended,
    features: [],
    action: { label: "Choose", href: `/start?plan=${id}` },
  });
  await openPiece(page, show, {
    props: { plans: [plan("one", 9), plan("two", 48, true), plan("three", 1_250_000)] },
  });
  const heads = await page.locator("thead th:has(a)").evaluateAll((all) =>
    all.map((head) => {
      const at = (part: string) =>
        head.querySelector(part)?.getBoundingClientRect() ?? new DOMRect();
      return { price: at("[data-slot=plan-price-line]").height, button: at("a").top };
    }),
  );
  expect(heads.at(-1)?.price).toBeGreaterThan(heads[0]?.price ?? 0);
  expect(new Set(heads.map(({ button }) => Math.round(button))).size).toBe(1);
});

test("is a table with two plans on a phone, and every cell says something", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPiece(page, show);
  await expect(page.getByRole("table", { name: "What each plan holds" })).toBeVisible();
  const line = page.getByRole("row", { name: /^Events a year/ });
  await expect(line.getByRole("cell")).toHaveText(["2", "No limit"]);
  const empty = await page
    .getByRole("cell")
    .evaluateAll((cells) => cells.filter((cell) => !cell.textContent?.trim()).length);
  expect(empty).toBe(0);
});

test("choosing the plan of the other list changes their places, and the focus goes with it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPiece(page, show);
  const [one, two] = [
    page.getByRole("combobox", { name: "First plan" }),
    page.getByRole("combobox", { name: "Second plan" }),
  ];
  await expect(one).toHaveText("Room");
  await expect(two).toHaveText("House");
  await one.click();
  await page.getByRole("option", { name: "House" }).click();
  await expect(one).toHaveText("House");
  await expect(two).toHaveText("Room");
  await expect(one).toBeFocused();
  const line = page.getByRole("row", { name: /^Events a year/ });
  const places = await line
    .getByRole("cell")
    .evaluateAll((cells) =>
      cells.map((cell) => [cell.textContent, cell.getBoundingClientRect().left] as const),
    );
  expect(places.sort((a, b) => a[1] - b[1]).map(([text]) => text)).toEqual(["No limit", "2"]);
});

test("a phone leaves out what its two plans have in common, and a wide page what all have", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPiece(page, show);
  // Room and House are alike here, and Town isn't.
  const houses = page.getByRole("row", { name: /^Houses/ });
  await expect(houses).toBeVisible();
  await page.getByRole("switch", { name: "Only what differs" }).click();
  await expect(houses).toBeHidden();
  await expect(page.getByRole("row", { name: /^Events a year/ })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(houses).toBeVisible();
  await expect(page.getByRole("row", { name: /^Board and checklists/ })).toHaveCount(0);
});

test("going back with the keyboard, the focus never hides under the heads", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "About somebody to call" }).focus();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  for (const name of ["About one stock", "About shifts", "About last year's plan"]) {
    await page.keyboard.press("Shift+Tab");
    const button = page.getByRole("button", { name });
    await expect(button).toBeFocused();
    const under = await button.evaluate((one) => {
      const head = document.querySelector("thead") as HTMLElement;
      return head.getBoundingClientRect().bottom - one.getBoundingClientRect().top;
    });
    expect(under).toBeLessThanOrEqual(0);
  }
});
