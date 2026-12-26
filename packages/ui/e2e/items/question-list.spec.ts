import { expect, type Page, test } from "@playwright/test";
import { gapsIn, itemPage, type OpenOptions } from "./page.js";

const { open } = itemPage("question-list");

/** Below the header of 60 px, with 16 px of air. */
const PLACE = 76;

const question = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const refunds = (page: Page) => question(page, "How do refunds work?");
const top = (page: Page, name: string) =>
  question(page, name).evaluate((button) => button.getBoundingClientRect().top);
const place = (page: Page) => page.evaluate(() => scrollY);

/** Comes to a scene from elsewhere, with an address that names a question. */
async function load(page: Page, scene: string, hash: string, options?: OpenOptions) {
  await open(page, scene, options);
  const url = page.url();
  await page.goto("about:blank");
  await page.goto(`${url}${hash}`, { waitUntil: "domcontentloaded" });
}

test("a link opens its answer, below a header that sticks", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Page");
  await page.getByRole("link", { name: "Refunds" }).click();
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "true");
  await expect(refunds(page)).toBeFocused();
  await expect.poll(() => top(page, "How do refunds work?")).toBeCloseTo(PLACE, 0);
  await expect(page.getByText("Within a week, to the same card.")).toBeVisible();

  // Closed by hand, the same link opens it again.
  await page.keyboard.press("Enter");
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("link", { name: "Refunds" }).click();
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "true");
  await expect(refunds(page)).toBeFocused();
});

test("an address opens its answer when the page loads", { tag: "@engines" }, async ({ page }) => {
  await load(page, "Page", "#refunds");
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "true");
  await expect(refunds(page)).toBeFocused();
  await expect.poll(() => top(page, "How do refunds work?")).toBeCloseTo(PLACE, 0);
});

test("so it does in a list that only a script draws", { tag: "@engines" }, async ({ page }) => {
  await load(page, "Late", "#refunds");
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "true");
  await expect(refunds(page)).toBeFocused();
  await expect.poll(() => top(page, "How do refunds work?")).toBeCloseTo(PLACE, 0);
});

test("and for a router's link, which scrolls nothing", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Page");
  await page.getByRole("button", { name: "Repairs, by a router" }).click();
  await expect(question(page, "Do you repair lids?")).toHaveAttribute("aria-expanded", "true");
  await expect(question(page, "Do you repair lids?")).toBeFocused();
  await expect.poll(() => top(page, "Do you repair lids?")).toBeCloseTo(PLACE, 0);
});

test("a reader who has gone on before React came is left alone", async ({ page }) => {
  await load(page, "Page", "#refunds", { hydrate: 1500 });
  await expect.poll(() => place(page)).toBeGreaterThan(1500);
  await page.getByLabel("Name").focus();
  await page.evaluate(() => scrollTo(0, 900));
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "true");
  // Two frames and more, in which it would have moved.
  await page.waitForTimeout(200);
  expect(await place(page)).toBe(900);
  await expect(page.getByLabel("Name")).toBeFocused();
});

test("Back leads to where the reader was", { tag: "@engines" }, async ({ page, browserName }) => {
  await open(page, "Page");
  await page.getByRole("link", { name: "Refunds" }).click();
  await expect(refunds(page)).toBeFocused();
  const question = await place(page);
  // They read on, and the question is above the window now.
  await page.evaluate(() => scrollBy(0, 700));
  const far = await place(page);
  await page.getByRole("link", { name: "Terms" }).click();
  await expect.poll(() => place(page)).toBeGreaterThan(far + 500);
  await page.goBack();
  // Chromium goes to the place that the address names, on a page without a list too.
  const back = browserName === "chromium" ? question : far;
  await expect.poll(() => place(page)).toBeCloseTo(back, 0);
  await page.waitForTimeout(200);
  expect(await place(page)).toBeCloseTo(back, 0);
});

test("keeps the question in sight when a long answer above it closes", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "OneAtATime");
  await page.getByRole("link", { name: "Refunds" }).click();
  await expect(refunds(page)).toHaveAttribute("aria-expanded", "true");
  await expect(question(page, "How long does delivery take?")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(page.locator("#delivery")).toBeVisible();
  await expect(page.locator("[data-slot=accordion-content]").first()).toBeHidden();
  await expect.poll(() => top(page, "How do refunds work?")).toBeGreaterThan(59);
  expect(await top(page, "How do refunds work?")).toBeLessThan(120);
});

test("opening a question moves nothing above it", async ({ page }) => {
  await open(page, "Page");
  await question(page, "Do you repair lids?").scrollIntoViewIfNeeded();
  const before = await top(page, "How long does delivery take?");
  await question(page, "Do you repair lids?").click();
  await expect(page.getByText("Yes. Send us a photo first.")).toBeVisible();
  expect(await top(page, "How long does delivery take?")).toBe(before);
  // The button for the link comes after the answer.
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Copy link to: Do you repair lids?" }),
  ).toBeFocused();
});

test("shows every answer on paper", async ({ page }) => {
  await open(page, "Page");
  const answer = page.getByText("Within a week, to the same card.");
  await expect(answer).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(answer).toBeVisible();
  expect((await answer.boundingBox())?.height).toBeGreaterThan(15);
});

test("breaks words that are wider than its column", async ({ page }) => {
  await open(page, "Narrow");
  const outside = await page.getByTestId("narrow").evaluate((column) => {
    const { right } = column.getBoundingClientRect();
    // The button for the link reaches 8 px further, so that its icon stands below the chevron.
    return Array.from(column.querySelectorAll("*"))
      .filter((each) => each.getBoundingClientRect().right > right + 8.5)
      .map((each) => each.getAttribute("data-slot") ?? each.tagName);
  });
  expect(outside).toEqual([]);
});

test.describe("without a script", () => {
  test.use({ javaScriptEnabled: false });

  test("shows every answer", async ({ page }) => {
    await open(page, "Page", { hydrate: "never" });
    await expect(page.getByText("Two working days.")).toBeVisible();
    await expect(page.getByText("Within a week, to the same card.")).toBeVisible();
  });
});

test("an answer has its gaps, whatever reset the page has", async ({ page }) => {
  for (const host of ["none", "reset"] as const) {
    await open(page, "Text", { host });
    expect(await gapsIn(page.locator("[data-slot=question-answer]")), host).toEqual([
      "p 0px 0px",
      "p 12px 0px",
      "ul 12px 20px",
      "li 0px 0px",
      "li 4px 0px",
    ]);
  }
});
