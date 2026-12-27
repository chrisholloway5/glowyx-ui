import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "pricing-cards", show: "block" };

const plan = (id: string, name: string, more: object = {}) => ({
  id,
  name,
  description: "For a team.",
  currency: "USD",
  prices: { month: 48, year: 480 },
  features: ["One", "Two", "Three"].map((text) => ({ text })),
  action: { label: `Choose ${name}`, href: `/start?plan=${id}` },
  ...more,
});

/** How many different tops the first of each card's parts have: 1 when they are level. */
const tops = (page: Page, part: string) =>
  page
    .locator("[data-slot=section] ul > li:has(h3)")
    .evaluateAll(
      (cards, query) =>
        new Set(
          cards.map((card) =>
            Math.round(card.querySelector(query)?.getBoundingClientRect().top ?? -1),
          ),
        ).size,
      part,
    );

test("names, prices and buttons stand level, however long the words of one plan are", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const long =
    "For a reading now and then, the summer party of the whole street, and the evening before it.";
  await openPiece(page, show, {
    props: {
      plans: [
        plan("a", "Room"),
        plan("b", "House", { description: long }),
        plan("c", "Town", { price: "custom", prices: undefined }),
      ],
    },
  });
  for (const part of ["h3", "[data-slot=plan-price]", "a", "ul"])
    expect(await tops(page, part)).toBe(1);
});

test("three plans are as wide as a tablet, one below the other, and four stand two by two", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await openPiece(page, show);
  expect(await tops(page, "h3")).toBe(3);
  // Each with its list beside the price: below it, half of the card would be empty.
  const beside = await page.locator("[data-slot=section] ul > li:has(h3)").evaluateAll((cards) =>
    cards.map((card) => {
      const at = (part: string) => card.querySelector(part)?.getBoundingClientRect() as DOMRect;
      const [list, price] = [at("ul"), at("[data-slot=plan-price]")];
      return list.left >= price.right && list.top < price.top;
    }),
  );
  expect(beside).toEqual([true, true, true]);
  const plans = ["a", "b", "c", "d"].map((id) => plan(id, id.toUpperCase()));
  await openPiece(page, show, { props: { plans } });
  expect(await tops(page, "h3")).toBe(2);
});

test("the year changes prices and addresses, and moves nothing", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const height = () =>
    page
      .locator("[data-slot=section]")
      .evaluate((section) => section.getBoundingClientRect().height);
  const before = await height();
  const choose = page.getByRole("link", { name: "Choose House" });
  await expect(choose).toHaveAttribute("href", /period=month/);
  await page.getByRole("radio", { name: "Yearly" }).click();
  await expect(choose).toHaveAttribute("href", /period=year/);
  await expect(page.locator("[data-slot=section]")).toContainText("$480");
  expect(await height()).toBe(before);
});

test("the button for the rest of a long list hands the focus on to the first new point", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const features = Array.from({ length: 8 }, (_, i) => ({ text: `Point ${i + 1}` }));
  await openPiece(page, show, {
    props: { plans: [plan("a", "Room"), plan("b", "House", { features })] },
  });
  await expect(page.getByText("Point 6")).toBeHidden();
  await page.getByRole("button", { name: "Show 3 more" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: /^Point 6$/ })).toBeFocused();
  await expect(page.getByText("Point 8")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Show/ })).toHaveCount(0);
});
